import prisma from '../../config/database';
import { generateOrderNumber } from '../../utils/orderNumber';
import { CreateOrderDto, UpdateOrderStatusDto } from './orders.schema';
import { SocketEmitter } from '../../socket';
import { ORDER_STATUS_FLOW } from '../../config/constants';
import { Prisma } from '@prisma/client';

// Fetch settings helper
async function getTaxEnabled(): Promise<boolean> {
  const setting = await prisma.setting.findUnique({ where: { key: 'tax_enabled' } });
  return setting?.value === 'true';
}

async function getTaxRate(): Promise<number> {
  const setting = await prisma.setting.findUnique({ where: { key: 'tax_rate' } });
  return setting ? parseFloat(setting.value) : 0.11;
}

export class OrdersService {
  /**
   * Creates a new order from either QR self-order or POS manual input.
   *
   * Business logic:
   *  1. Validate session token (if QR order) or table (if POS)
   *  2. Fetch current menu prices (snapshot into order_items)
   *  3. Calculate subtotal, tax, total
   *  4. Create order + items in a DB transaction
   *  5. Broadcast via Socket.io to kasir & kitchen
   */
  async create(dto: CreateOrderDto, userId?: string) {
    // --- Resolve table & session ---
    let tableId: string | null = null;
    let qrSessionId: string | null = null;

    if (dto.orderSource === 'qr_self_order' && dto.sessionToken) {
      const session = await prisma.qrSession.findUnique({
        where: { sessionToken: dto.sessionToken },
      });
      if (!session || !session.isActive) throw new Error('Invalid or expired QR session');
      if (new Date() > session.expiresAt) throw new Error('QR session has expired');
      tableId = session.tableId;
      qrSessionId = session.id;
    } else if (dto.tableId) {
      tableId = dto.tableId;
    }

    // --- Fetch menu items & validate availability ---
    const menuIds = dto.items.map((i) => i.menuId);
    const menus = await prisma.menu.findMany({ where: { id: { in: menuIds } } });

    if (menus.length !== menuIds.length) {
      throw new Error('One or more menu items not found');
    }

    const unavailable = menus.filter((m) => !m.isAvailable);
    if (unavailable.length > 0) {
      throw new Error(`Items not available: ${unavailable.map((m) => m.name).join(', ')}`);
    }

    // --- Calculate totals ---
    let subtotal = new Prisma.Decimal(0);
    const itemsData = dto.items.map((item) => {
      const menu = menus.find((m) => m.id === item.menuId)!;
      const itemSubtotal = menu.price.mul(item.quantity);
      subtotal = subtotal.add(itemSubtotal);

      return {
        menuId: item.menuId,
        menuName: menu.name,
        menuPrice: menu.price,
        quantity: item.quantity,
        subtotal: itemSubtotal,
        notes: item.notes ?? null,
      };
    });

    const taxEnabled = await getTaxEnabled();
    const taxRate = taxEnabled ? await getTaxRate() : 0;
    const taxAmount = subtotal.mul(taxRate);
    const totalAmount = subtotal.add(taxAmount);

    // --- Create order in a transaction ---
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          tableId,
          qrSessionId,
          userId: userId ?? null,
          orderSource: dto.orderSource,
          orderType: dto.orderType,
          status: 'pending',
          subtotal,
          taxAmount,
          totalAmount,
          notes: dto.notes ?? null,
          customerName: dto.customerName ?? null,
          orderItems: { createMany: { data: itemsData } },
        },
        include: {
          orderItems: true,
          table: { select: { id: true, tableNumber: true } },
        },
      });

      // Update stock if tracked
      for (const item of dto.items) {
        const menu = menus.find((m) => m.id === item.menuId)!;
        if (menu.stockCount !== null) {
          await tx.menu.update({
            where: { id: item.menuId },
            data: { stockCount: { decrement: item.quantity } },
          });
        }
      }

      return newOrder;
    });

    // --- Broadcast to kasir & kitchen via Socket.io ---
    SocketEmitter.newOrder(order);

    return order;
  }

  async findAll(filters: {
    status?: string;
    orderSource?: string;
    date?: string;
    page: number;
    limit: number;
    skip: number;
  }) {
    const where: Prisma.OrderWhereInput = {};
    if (filters.status) where.status = filters.status as never;
    if (filters.orderSource) where.orderSource = filters.orderSource as never;
    if (filters.date) {
      const start = new Date(filters.date);
      const end = new Date(filters.date);
      end.setDate(end.getDate() + 1);
      where.createdAt = { gte: start, lt: end };
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          orderItems: true,
          table: { select: { id: true, tableNumber: true } },
          user: { select: { id: true, name: true } },
          payment: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: filters.skip,
        take: filters.limit,
      }),
      prisma.order.count({ where }),
    ]);

    return { orders, total };
  }

  async findById(id: string) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        orderItems: { include: { menu: { select: { id: true, imageUrl: true } } } },
        table: { select: { id: true, tableNumber: true } },
        user: { select: { id: true, name: true } },
        payment: true,
      },
    });
    if (!order) throw new Error('Order not found');
    return order;
  }

  /**
   * Updates order status with validation against allowed transitions.
   * Broadcasts status change via Socket.io.
   */
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw new Error('Order not found');

    const allowedNextStatuses = ORDER_STATUS_FLOW[order.status] ?? [];
    if (!allowedNextStatuses.includes(dto.status)) {
      throw new Error(
        `Cannot transition order from '${order.status}' to '${dto.status}'`,
      );
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status: dto.status },
    });

    SocketEmitter.orderStatusUpdate(id, dto.status, order.tableId ?? undefined);

    if (dto.status === 'ready') {
      SocketEmitter.kitchenOrderReady(id);
    }

    return updated;
  }

  /** Returns active (non-completed/cancelled) orders for the live queue */
  async getQueue() {
    return prisma.order.findMany({
      where: {
        status: { notIn: ['completed', 'cancelled'] },
      },
      include: {
        orderItems: true,
        table: { select: { id: true, tableNumber: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }
}

export const ordersService = new OrdersService();
