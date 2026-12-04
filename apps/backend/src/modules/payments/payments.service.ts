import midtransClient from 'midtrans-client';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../../config/database';
import { env } from '../../config/env';
import { SocketEmitter } from '../../socket';
import { InitiatePaymentDto, CashConfirmDto } from './payments.schema';
import { logger } from '../../utils/logger';

/**
 * Midtrans Snap client (singleton).
 * Snap is the hosted payment page — easiest integration for demo/KP.
 */
const snap = new midtransClient.Snap({
  isProduction: env.MIDTRANS_IS_PRODUCTION,
  serverKey: env.MIDTRANS_SERVER_KEY,
  clientKey: env.MIDTRANS_CLIENT_KEY,
});

export class PaymentsService {
  /**
   * Initiates a payment for an order.
   *
   * For Midtrans methods (qris, transfer, midtrans):
   *  - Creates a Snap transaction and returns the snap_token + redirect URL
   *  - Client renders the Snap popup using the token
   *
   * For cash:
   *  - Creates a pending payment record (confirmed separately by kasir)
   */
  async initiatePayment(dto: InitiatePaymentDto) {
    const order = await prisma.order.findUnique({
      where: { id: dto.orderId },
      include: {
        orderItems: true,
        user: { select: { name: true, email: true } },
      },
    });

    if (!order) throw new Error('Order not found');
    if (order.status === 'cancelled') throw new Error('Cannot pay a cancelled order');

    // Prevent duplicate payment initiation
    const existingPayment = await prisma.payment.findUnique({ where: { orderId: dto.orderId } });
    if (existingPayment && existingPayment.status === 'paid') {
      throw new Error('Order is already paid');
    }

    if (dto.paymentMethod === 'cash') {
      // Cash: just create a pending record — kasir confirms manually
      const payment = await prisma.payment.upsert({
        where: { orderId: dto.orderId },
        update: { paymentMethod: 'cash', status: 'pending' },
        create: {
          orderId: dto.orderId,
          paymentMethod: 'cash',
          status: 'pending',
          amount: order.totalAmount,
        },
      });
      return { payment, snapToken: null, paymentUrl: null };
    }

    // --- Midtrans Snap ---
    const midtransOrderId = `${order.orderNumber}-${Date.now()}`;

    // Build item_details — must sum exactly to gross_amount
    const itemDetails = order.orderItems.map((item) => ({
      id: item.menuId,
      price: Math.round(Number(item.menuPrice)),
      quantity: item.quantity,
      name: item.menuName.substring(0, 50), // Midtrans name limit
    }));

    // If PPN is applied, add a tax line item so sum == totalAmount
    const taxAmount = Math.round(Number(order.taxAmount));
    if (taxAmount > 0) {
      itemDetails.push({
        id: 'TAX',
        price: taxAmount,
        quantity: 1,
        name: 'PPN 11%',
      });
    }

    const transactionDetails = {
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: Math.round(Number(order.totalAmount)),
      },
      item_details: itemDetails,
      customer_details: {
        first_name: order.customerName ?? order.user?.name ?? 'Customer',
        email: order.user?.email ?? 'customer@example.com',
      },
      callbacks: {
        finish: `${env.CUSTOMER_APP_URL}/order/${order.id}/status`,
      },
    };

    let snapToken: string;
    let paymentUrl: string;

    try {
      const snapResponse = await snap.createTransaction(transactionDetails);
      snapToken = snapResponse.token;
      paymentUrl = snapResponse.redirect_url;
    } catch (err) {
      logger.error({ err, orderId: dto.orderId }, 'Midtrans Snap error');

      // Di dev mode: gunakan mock token agar flow bisa ditest tanpa key valid
      // HAPUS ini sebelum deploy ke production
      if (env.isDev()) {
        logger.warn('Menggunakan mock Midtrans token (dev mode) — ganti dengan Sandbox key yang valid');
        snapToken = `mock-snap-token-${uuidv4()}`;
        paymentUrl = `${env.APP_URL}/api/payments/mock-pay/${dto.orderId}`;
      } else {
        throw new Error('Failed to create payment with Midtrans');
      }
    }

    const payment = await prisma.payment.upsert({
      where: { orderId: dto.orderId },
      update: {
        paymentMethod: dto.paymentMethod,
        status: 'pending',
        midtransOrderId,
        snapToken,
        paymentUrl,
      },
      create: {
        orderId: dto.orderId,
        paymentMethod: dto.paymentMethod,
        status: 'pending',
        amount: order.totalAmount,
        midtransOrderId,
        snapToken,
        paymentUrl,
      },
    });

    return { payment, snapToken, paymentUrl };
  }

  /**
   * Handles Midtrans payment notification webhook.
   *
   * Security: validates the signature_key sent by Midtrans to ensure
   * the request is genuine and not spoofed.
   *
   * Signature formula (from Midtrans docs):
   *   SHA512( order_id + status_code + gross_amount + server_key )
   */
  async handleWebhook(body: Record<string, string>) {
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
      payment_type,
      transaction_id,
    } = body;

    // --- Validate signature ---
    // Midtrans formula: SHA512(order_id + status_code + gross_amount + server_key)
    const expectedSignature = crypto
      .createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${env.MIDTRANS_SERVER_KEY}`)
      .digest('hex');

    if (signature_key !== expectedSignature) {
      // Di production: WAJIB reject — signature tidak valid berarti request palsu
      // Di development/sandbox: log warning tapi tetap proses untuk kemudahan testing
      if (env.isProd()) {
        logger.warn({
          order_id,
          expected: expectedSignature.substring(0, 16) + '...',
          received: signature_key?.substring(0, 16) + '...',
        }, 'Midtrans webhook signature mismatch — request ditolak');
        throw new Error('Invalid webhook signature');
      } else {
        logger.warn({
          order_id,
          note: 'Signature mismatch di dev mode — tetap diproses. Pastikan MIDTRANS_SERVER_KEY sama dengan di dashboard sandbox Midtrans.',
        }, 'Webhook signature mismatch (dev mode: lanjut proses)');
      }
    }

    // --- Find the payment by midtrans_order_id ---
    const payment = await prisma.payment.findFirst({
      where: { midtransOrderId: order_id },
      include: { order: true },
    });

    if (!payment) {
      logger.warn({ order_id }, 'Payment not found for webhook');
      return { message: 'Payment not found' };
    }

    // --- Map Midtrans status to our PaymentStatus ---
    let newStatus: 'paid' | 'failed' | 'expired' | 'pending' = 'pending';

    if (
      transaction_status === 'capture' ||
      transaction_status === 'settlement'
    ) {
      // settlement = final; capture = for credit card (requires fraud check)
      if (fraud_status === 'accept' || !fraud_status) {
        newStatus = 'paid';
      } else {
        newStatus = 'failed';
      }
    } else if (
      transaction_status === 'cancel' ||
      transaction_status === 'deny' ||
      transaction_status === 'failure'
    ) {
      newStatus = 'failed';
    } else if (transaction_status === 'expire') {
      newStatus = 'expired';
    }

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: newStatus,
        paymentChannel: payment_type,
        midtransTransactionId: transaction_id,
        paidAt: newStatus === 'paid' ? new Date() : null,
      },
    });

    if (newStatus === 'paid') {
      // Advance order status to 'confirmed'
      await prisma.order.update({
        where: { id: payment.orderId },
        data: { status: 'confirmed' },
      });

      // Reset meja ke available + tutup QR session
      await this.releaseTable(payment.orderId);

      SocketEmitter.paymentConfirmed(payment.orderId, payment.order.tableId ?? undefined);
      SocketEmitter.orderStatusUpdate(payment.orderId, 'confirmed', payment.order.tableId ?? undefined);
    }

    logger.info({ order_id, newStatus }, 'Webhook processed');
    return { message: 'OK' };
  }

  /**
   * Kasir manually confirms a cash payment.
   */
  async confirmCash(dto: CashConfirmDto) {
    const payment = await prisma.payment.findUnique({ where: { orderId: dto.orderId } });
    if (!payment) throw new Error('Payment record not found');
    if (payment.status === 'paid') throw new Error('Already paid');

    const order = await prisma.order.findUnique({ where: { id: dto.orderId } });
    if (!order) throw new Error('Order not found');

    const change = dto.amountPaid ? Number(dto.amountPaid) - Number(order.totalAmount) : 0;

    const [updatedPayment] = await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'paid', paidAt: new Date(), paymentMethod: 'cash' },
      }),
      prisma.order.update({
        where: { id: dto.orderId },
        data: { status: 'confirmed' },
      }),
    ]);

    // Reset meja ke available + tutup QR session
    await this.releaseTable(dto.orderId);

    SocketEmitter.paymentConfirmed(dto.orderId, order.tableId ?? undefined);
    SocketEmitter.orderStatusUpdate(dto.orderId, 'confirmed', order.tableId ?? undefined);

    return { payment: updatedPayment, change: Math.max(0, change) };
  }

  /**
   * Helper: tandai meja available + nonaktifkan QR session setelah bayar.
   * Dipanggil dari confirmCash, handleWebhook, dan confirmMockPayment.
   */
  private async releaseTable(orderId: string): Promise<void> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { tableId: true, qrSessionId: true },
    });
    if (!order?.tableId) return;

    // Nonaktifkan QR session yang terkait
    if (order.qrSessionId) {
      await prisma.qrSession.update({
        where: { id: order.qrSessionId },
        data: { isActive: false },
      });
    } else {
      // Fallback: nonaktifkan semua sesi aktif di meja ini
      await prisma.qrSession.updateMany({
        where: { tableId: order.tableId, isActive: true },
        data: { isActive: false },
      });
    }

    // Reset status meja ke available
    await prisma.table.update({
      where: { id: order.tableId },
      data: { status: 'available' },
    });

    logger.info({ orderId, tableId: order.tableId }, 'Meja direset ke available, QR session ditutup');
  }

  async getByOrderId(orderId: string) {
    const payment = await prisma.payment.findUnique({ where: { orderId } });
    if (!payment) throw new Error('Payment not found');
    return payment;
  }

  /**
   * Mock payment konfirmasi — dev/demo only.
   * Tandai payment sebagai paid tanpa Midtrans.
   */
  async confirmMockPayment(orderId: string) {
    const payment = await prisma.payment.findUnique({ where: { orderId } });
    if (!payment) throw new Error('Payment not found');

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error('Order not found');

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'paid', paidAt: new Date(), paymentChannel: 'mock' },
      }),
      prisma.order.update({
        where: { id: orderId },
        data: { status: 'confirmed' },
      }),
    ]);

    // Reset meja ke available + tutup QR session
    await this.releaseTable(orderId);

    SocketEmitter.paymentConfirmed(orderId, order.tableId ?? undefined);
    SocketEmitter.orderStatusUpdate(orderId, 'confirmed', order.tableId ?? undefined);

    logger.info({ orderId }, 'Mock payment confirmed (dev mode)');
    return { message: 'Mock payment confirmed' };
  }
}

export const paymentsService = new PaymentsService();
