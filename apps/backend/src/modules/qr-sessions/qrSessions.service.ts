import prisma from '../../config/database';

export class QrSessionsService {
  /**
   * Validates a session token from the QR scan.
   * Returns table info if the session is active and not expired.
   * Called by the customer app immediately after scanning.
   */
  async validateToken(token: string) {
    const session = await prisma.qrSession.findUnique({
      where: { sessionToken: token },
      include: {
        table: { select: { id: true, tableNumber: true, capacity: true, status: true } },
      },
    });

    if (!session) throw new Error('Invalid QR code');
    if (!session.isActive) throw new Error('This QR code has been deactivated');
    if (new Date() > session.expiresAt) {
      // Auto-deactivate expired session
      await prisma.qrSession.update({ where: { id: session.id }, data: { isActive: false } });
      throw new Error('QR code has expired — please ask staff to generate a new one');
    }

    return {
      sessionId: session.id,
      table: session.table,
      expiresAt: session.expiresAt,
    };
  }

  /**
   * Closes a session (e.g., after bill is fully settled).
   * Resets table status back to 'available'.
   */
  async closeSession(token: string) {
    const session = await prisma.qrSession.findUnique({
      where: { sessionToken: token },
    });

    if (!session) throw new Error('Session not found');

    await prisma.qrSession.update({
      where: { id: session.id },
      data: { isActive: false },
    });

    await prisma.table.update({
      where: { id: session.tableId },
      data: { status: 'available' },
    });

    return { message: 'Session closed' };
  }
}

export const qrSessionsService = new QrSessionsService();
