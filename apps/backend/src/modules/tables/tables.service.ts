import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';
import prisma from '../../config/database';
import { env } from '../../config/env';
import { CreateTableDto, UpdateTableDto } from './tables.schema';
import { QR_SESSION_EXPIRE_HOURS } from '../../config/constants';

export class TablesService {
  async findAll() {
    return prisma.table.findMany({
      orderBy: { tableNumber: 'asc' },
      include: {
        qrSessions: {
          where: { isActive: true },
          take: 1,
          select: { id: true, sessionToken: true, qrCodeUrl: true, expiresAt: true, isActive: true },
        },
      },
    });
  }

  async findById(id: string) {
    const table = await prisma.table.findUnique({
      where: { id },
      include: {
        qrSessions: { where: { isActive: true }, take: 1 },
      },
    });
    if (!table) throw new Error('Table not found');
    return table;
  }

  async create(dto: CreateTableDto) {
    return prisma.table.create({ data: dto });
  }

  async update(id: string, dto: UpdateTableDto) {
    return prisma.table.update({ where: { id }, data: dto });
  }

  async delete(id: string) {
    return prisma.table.delete({ where: { id } });
  }

  /**
   * Generates (or rotates) a QR session for a table.
   *
   * Flow:
   *  1. Deactivate any existing active session for this table
   *  2. Create new session with a fresh UUID token
   *  3. Encode the customer-app deep-link URL into a QR code (base64 PNG)
   *  4. Return the new session
   *
   * The QR URL pattern: {CUSTOMER_APP_URL}/menu?token={sessionToken}
   */
  async generateQrSession(tableId: string) {
    const table = await prisma.table.findUnique({ where: { id: tableId } });
    if (!table) throw new Error('Table not found');

    // Deactivate old sessions
    await prisma.qrSession.updateMany({
      where: { tableId, isActive: true },
      data: { isActive: false },
    });

    const sessionToken = uuidv4();
    const qrUrl = `${env.CUSTOMER_APP_URL}/menu?token=${sessionToken}`;

    // Generate QR as base64 data URI (no file system needed)
    const qrCodeDataUrl = await QRCode.toDataURL(qrUrl, {
      width: 400,
      margin: 2,
      color: { dark: '#1a1a1a', light: '#ffffff' },
    });

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + QR_SESSION_EXPIRE_HOURS);

    const session = await prisma.qrSession.create({
      data: {
        tableId,
        sessionToken,
        qrCodeUrl: qrCodeDataUrl,
        isActive: true,
        expiresAt,
      },
    });

    // Mark table as occupied
    await prisma.table.update({ where: { id: tableId }, data: { status: 'occupied' } });

    return { session, qrUrl };
  }

  async getActiveSession(tableId: string) {
    return prisma.qrSession.findFirst({
      where: { tableId, isActive: true },
    });
  }

  /**
   * Generate QR untuk semua meja sekaligus.
   * Skip meja yang sudah punya QR aktif & belum expire.
   * Dipakai dari Admin Dashboard tombol "Generate Semua QR".
   */
  async generateAllQrSessions() {
    const tables = await prisma.table.findMany({ orderBy: { tableNumber: 'asc' } });
    const results: { tableNumber: string; status: 'generated' | 'skipped'; qrUrl?: string }[] = [];

    for (const table of tables) {
      const existing = await prisma.qrSession.findFirst({
        where: {
          tableId: table.id,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
      });

      if (existing) {
        results.push({ tableNumber: table.tableNumber, status: 'skipped' });
        continue;
      }

      const result = await this.generateQrSession(table.id);
      results.push({
        tableNumber: table.tableNumber,
        status: 'generated',
        qrUrl: result.qrUrl,
      });
    }

    return results;
  }
}

export const tablesService = new TablesService();
