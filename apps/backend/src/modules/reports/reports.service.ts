import prisma from '../../config/database';
import { Prisma } from '@prisma/client';

interface DateRangeFilter {
  startDate?: string;
  endDate?: string;
}

export class ReportsService {
  private getDateRange(filter: DateRangeFilter) {
    const start = filter.startDate ? new Date(filter.startDate) : (() => {
      const d = new Date(); d.setDate(d.getDate() - 30); return d;
    })();
    const end = filter.endDate ? new Date(filter.endDate) : new Date();
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  async getSalesReport(filter: DateRangeFilter) {
    const { start, end } = this.getDateRange(filter);

    const orders = await prisma.order.findMany({
      where: {
        status: 'completed',
        createdAt: { gte: start, lte: end },
      },
      include: { payment: true },
    });

    const totalRevenue = orders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const totalOrders = orders.length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Daily breakdown
    const dailyMap = new Map<string, { revenue: number; orders: number }>();
    for (const order of orders) {
      const day = order.createdAt.toISOString().slice(0, 10);
      const existing = dailyMap.get(day) ?? { revenue: 0, orders: 0 };
      dailyMap.set(day, {
        revenue: existing.revenue + Number(order.totalAmount),
        orders: existing.orders + 1,
      });
    }

    const daily = Array.from(dailyMap.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      summary: { totalRevenue, totalOrders, avgOrderValue },
      daily,
    };
  }

  async getTopMenus(filter: DateRangeFilter & { limit?: number }) {
    const { start, end } = this.getDateRange(filter);
    const limit = filter.limit ?? 10;

    const result = await prisma.orderItem.groupBy({
      by: ['menuId', 'menuName'],
      where: {
        order: {
          status: 'completed',
          createdAt: { gte: start, lte: end },
        },
      },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });

    return result.map((item) => ({
      menuId: item.menuId,
      menuName: item.menuName,
      totalQuantity: item._sum.quantity ?? 0,
      totalRevenue: Number(item._sum.subtotal ?? 0),
    }));
  }

  async getByChannel(filter: DateRangeFilter) {
    const { start, end } = this.getDateRange(filter);

    const [qrOrders, posOrders] = await Promise.all([
      prisma.order.aggregate({
        where: { orderSource: 'qr_self_order', status: 'completed', createdAt: { gte: start, lte: end } },
        _count: true,
        _sum: { totalAmount: true },
      }),
      prisma.order.aggregate({
        where: { orderSource: 'pos_manual', status: 'completed', createdAt: { gte: start, lte: end } },
        _count: true,
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      qr_self_order: {
        orders: qrOrders._count,
        revenue: Number(qrOrders._sum.totalAmount ?? 0),
      },
      pos_manual: {
        orders: posOrders._count,
        revenue: Number(posOrders._sum.totalAmount ?? 0),
      },
    };
  }
}

export const reportsService = new ReportsService();
