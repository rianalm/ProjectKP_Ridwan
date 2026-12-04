/**
 * MyOrdersPage — Riwayat pesanan dalam sesi QR saat ini.
 * URL: /my-orders
 *
 * Data diambil dari localStorage (cartStore.orderHistory) lalu
 * di-fetch ke backend untuk mendapatkan status terkini.
 * Tidak memerlukan login — hanya valid selama sesi QR aktif.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Coffee, ReceiptText, ChevronRight, Clock, ChefHat, Bell, CheckCircle2, XCircle } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { orderApi } from '../services/api';
import type { Order } from '../types';
import { formatRupiah, formatDate, ORDER_STATUS_LABEL } from '../utils/format';

const STATUS_STYLE: Record<string, { color: string; icon: React.ReactNode }> = {
  pending:   { color: 'bg-yellow-50 text-yellow-700 border-yellow-200', icon: <Clock size={13} /> },
  confirmed: { color: 'bg-blue-50 text-blue-700 border-blue-200',       icon: <CheckCircle2 size={13} /> },
  preparing: { color: 'bg-orange-50 text-orange-700 border-orange-200', icon: <ChefHat size={13} /> },
  ready:     { color: 'bg-green-50 text-green-700 border-green-200',    icon: <Bell size={13} /> },
  completed: { color: 'bg-gray-50 text-gray-500 border-gray-200',       icon: <CheckCircle2 size={13} /> },
  cancelled: { color: 'bg-red-50 text-red-600 border-red-200',          icon: <XCircle size={13} /> },
};

export default function MyOrdersPage() {
  const navigate = useNavigate();
  const { orderHistory, sessionTableNumber } = useCartStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (orderHistory.length === 0) {
      setLoading(false);
      return;
    }

    // Fetch semua order dari history secara paralel
    Promise.allSettled(
      orderHistory.map((id) => orderApi.get(id).then((r) => r.data.data as Order))
    ).then((results) => {
      const loaded = results
        .filter((r): r is PromiseFulfilledResult<Order> => r.status === 'fulfilled')
        .map((r) => r.value)
        // Urutkan terbaru di atas
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setOrders(loaded);
      setLoading(false);
    });
  }, [orderHistory]);

  const totalSpent = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.totalAmount), 0);

  return (
    <div className="min-h-screen bg-cream-100 pb-10 max-w-lg mx-auto">

      {/* ── Header ─────────────────────────────────────── */}
      <div
        className="header-gradient text-white px-4 pb-6"
        style={{ paddingTop: 'max(2.5rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-1 rounded-xl active:bg-white/10 text-white"
          >
            <ChevronLeft size={22} />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-extrabold">Pesanan Saya</h1>
            {sessionTableNumber && (
              <p className="text-white/60 text-xs mt-0.5">Meja {sessionTableNumber} — sesi ini</p>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-gold-300">
            <Coffee size={15} />
            <span className="text-xs font-bold tracking-widest uppercase">KopiLuvium</span>
          </div>
        </div>

        {/* Summary */}
        {orders.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <p className="text-white/60 text-xs">Total Pesanan</p>
              <p className="text-white font-extrabold text-xl mt-0.5">{orders.length}x</p>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <p className="text-white/60 text-xs">Total Tagihan</p>
              <p className="text-gold-300 font-extrabold text-lg mt-0.5">{formatRupiah(totalSpent)}</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Content ────────────────────────────────────── */}
      <div className="px-4 -mt-2">
        {loading ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <div className="w-8 h-8 border-4 border-brand-200 border-t-brand-500 rounded-full animate-spin" />
            <p className="text-brand-400 text-sm">Memuat pesanan...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <ReceiptText size={48} className="text-brand-200 mb-4" />
            <p className="text-brand-500 font-bold text-lg">Belum ada pesanan</p>
            <p className="text-gray-400 text-sm mt-1 mb-6">Yuk pilih menu favoritmu!</p>
            <button
              onClick={() => navigate(-1)}
              className="header-gradient text-white font-bold px-6 py-3 rounded-2xl active:scale-95 transition-transform"
            >
              Lihat Menu
            </button>
          </div>
        ) : (
          <div className="space-y-3 pt-4">
            {orders.map((order) => {
              const style = STATUS_STYLE[order.status] ?? STATUS_STYLE.pending;
              const isPaid = order.payment?.status === 'paid';

              return (
                <button
                  key={order.id}
                  onClick={() => navigate(`/order/${order.id}/status`)}
                  className="w-full bg-white rounded-2xl shadow-sm border border-cream-200 p-4 text-left active:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-bold text-brand-500 text-sm">#{order.orderNumber}</p>
                      <p className="text-gray-400 text-xs mt-0.5">{formatDate(order.createdAt)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      {/* Status badge */}
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${style.color}`}>
                        {style.icon}
                        {ORDER_STATUS_LABEL[order.status] ?? order.status}
                      </span>
                      {/* Payment badge */}
                      <span className={`text-xs font-semibold ${isPaid ? 'text-green-600' : 'text-gold-600'}`}>
                        {isPaid ? '✓ Lunas' : '⏳ Belum bayar'}
                      </span>
                    </div>
                  </div>

                  {/* Item list ringkas */}
                  <div className="text-xs text-gray-500 space-y-0.5 mb-3">
                    {order.orderItems.slice(0, 3).map((item) => (
                      <p key={item.id}>
                        {item.menuName} <span className="text-gray-400">×{item.quantity}</span>
                      </p>
                    ))}
                    {order.orderItems.length > 3 && (
                      <p className="text-brand-400">+{order.orderItems.length - 3} item lainnya</p>
                    )}
                  </div>

                  {/* Total + arrow */}
                  <div className="flex items-center justify-between border-t border-cream-200 pt-2.5">
                    <span className="text-gold-600 font-extrabold">{formatRupiah(Number(order.totalAmount))}</span>
                    <ChevronRight size={16} className="text-brand-300" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
