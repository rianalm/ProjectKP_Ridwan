/**
 * KitchenPage — Real-time kitchen display system (KDS).
 *
 * Kanban board with three columns:
 *   Baru (confirmed) → Dimasak (preparing) → Siap Saji (ready)
 *
 * Updates arrive via Socket.io room:kitchen.
 * Staff on this page can advance an order's status by clicking the card action button.
 */
import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { ChefHat, Clock, Bell, RefreshCw, Utensils } from 'lucide-react';
import { orderApi } from '../../services/api';
import { useSocket } from '../../hooks/useSocket';
import type { Order } from '../../types';
import { Button } from '../../components/ui/Button';
import { formatDate } from '../../utils/format';

// ── Column definitions ────────────────────────
const COLUMNS: { status: string; next: string | null; label: string; color: string; bg: string; icon: React.ReactNode }[] = [
  {
    status: 'confirmed',
    next: 'preparing',
    label: 'Baru',
    color: 'text-blue-600',
    bg: 'bg-blue-50 border-blue-200',
    icon: <Clock size={18} className="text-blue-500" />,
  },
  {
    status: 'preparing',
    next: 'ready',
    label: 'Dimasak',
    color: 'text-purple-600',
    bg: 'bg-purple-50 border-purple-200',
    icon: <ChefHat size={18} className="text-purple-500" />,
  },
  {
    status: 'ready',
    next: null,
    label: 'Siap Saji',
    color: 'text-green-600',
    bg: 'bg-green-50 border-green-200',
    icon: <Bell size={18} className="text-green-500" />,
  },
];

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const socketRef = useSocket(['room:kitchen']);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await orderApi.getQueue();
      // Kitchen only shows confirmed, preparing, ready
      setOrders(
        (res.data.data as Order[]).filter((o) =>
          ['confirmed', 'preparing', 'ready'].includes(o.status),
        ),
      );
      setLastUpdated(new Date());
    } catch {
      toast.error('Gagal memuat antrian dapur');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // ── Socket listeners ──────────────────────────
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    const refresh = () => fetchOrders();

    socket.on('order:new', refresh);
    socket.on('order:status_update', refresh);

    return () => {
      socket.off('order:new', refresh);
      socket.off('order:status_update', refresh);
    };
  }, [fetchOrders]);

  // ── Advance status ────────────────────────────
  const handleAdvance = async (order: Order, nextStatus: string) => {
    try {
      await orderApi.updateStatus(order.id, nextStatus);
      toast.success(`${order.orderNumber} → ${nextStatus === 'ready' ? '🍽 Siap Saji!' : '👨‍🍳 Mulai Dimasak'}`);
      fetchOrders();
    } catch {
      toast.error('Gagal update status');
    }
  };

  const ordersInColumn = (status: string) =>
    orders.filter((o) => o.status === status);

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* ── Top bar ───────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-brand-500 rounded-xl flex items-center justify-center">
            <Utensils size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-tight">Kitchen Display</h1>
            <p className="text-gray-400 text-xs">
              {orders.length} pesanan aktif · update{' '}
              {lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
          </div>
        </div>
        <button
          onClick={fetchOrders}
          className="flex items-center gap-2 text-gray-400 hover:text-white text-sm bg-gray-700 hover:bg-gray-600 px-3 py-2 rounded-xl transition-colors"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* ── Kanban columns ────────────────────── */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-10 h-10 border-4 border-gray-700 border-t-brand-500 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-3 gap-4 p-4 overflow-hidden">
          {COLUMNS.map((col) => {
            const colOrders = ordersInColumn(col.status);
            return (
              <div key={col.status} className="flex flex-col overflow-hidden">
                {/* Column header */}
                <div className={`flex items-center justify-between px-4 py-3 rounded-2xl border mb-3 ${col.bg}`}>
                  <div className="flex items-center gap-2">
                    {col.icon}
                    <span className={`font-bold text-sm ${col.color}`}>{col.label}</span>
                  </div>
                  <span className={`text-2xl font-bold ${col.color}`}>{colOrders.length}</span>
                </div>

                {/* Cards */}
                <div className="flex-1 overflow-y-auto space-y-3 scrollbar-thin pr-1">
                  {colOrders.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 text-gray-600 text-sm">
                      <p>Tidak ada pesanan</p>
                    </div>
                  ) : (
                    colOrders.map((order) => (
                      <KitchenCard
                        key={order.id}
                        order={order}
                        nextStatus={col.next}
                        onAdvance={handleAdvance}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// KitchenCard — individual order card
// ─────────────────────────────────────────────
function KitchenCard({
  order,
  nextStatus,
  onAdvance,
}: {
  order: Order;
  nextStatus: string | null;
  onAdvance: (o: Order, s: string) => void;
}) {
  // ── Elapsed timer ─────────────────────────────
  const [elapsed, setElapsed] = useState('');

  useEffect(() => {
    const tick = () => {
      const diff = Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 1000);
      const m = Math.floor(diff / 60);
      const s = diff % 60;
      setElapsed(`${m}:${String(s).padStart(2, '0')}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [order.createdAt]);

  // Highlight cards that have been waiting more than 10 minutes
  const waitMinutes = Math.floor(
    (Date.now() - new Date(order.createdAt).getTime()) / 60000,
  );
  const isUrgent = waitMinutes >= 10 && order.status !== 'ready';

  return (
    <div
      className={`rounded-2xl border p-4 transition-all ${
        isUrgent
          ? 'bg-red-950 border-red-700 shadow-lg shadow-red-900/30'
          : order.status === 'ready'
          ? 'bg-green-950 border-green-700'
          : 'bg-gray-800 border-gray-700'
      }`}
    >
      {/* Card header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-bold text-white text-sm">{order.orderNumber}</p>
          <p className="text-gray-400 text-xs mt-0.5">
            {order.table ? `Meja ${order.table.tableNumber}` : '🥡 Take-Away'}
            {' · '}
            {order.orderSource === 'qr_self_order' ? '📱 QR' : '🖥 POS'}
          </p>
        </div>
        <div className={`text-xs font-bold px-2 py-1 rounded-full ${isUrgent ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-700 text-gray-300'}`}>
          ⏱ {elapsed}
        </div>
      </div>

      {/* Order items */}
      <div className="space-y-1.5 mb-4">
        {order.orderItems.map((item) => (
          <div key={item.id} className="flex items-start gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 text-xs font-bold flex-shrink-0 mt-0.5">
              {item.quantity}
            </span>
            <div>
              <p className="text-gray-100 text-sm font-medium leading-tight">{item.menuName}</p>
              {item.notes && (
                <p className="text-yellow-400 text-xs mt-0.5">⚠ {item.notes}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Notes */}
      {order.notes && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl px-3 py-2 mb-3 text-yellow-300 text-xs">
          📝 {order.notes}
        </div>
      )}

      {/* Action button */}
      {nextStatus && (
        <Button
          fullWidth
          size="sm"
          variant={order.status === 'preparing' ? 'success' : 'primary'}
          onClick={() => onAdvance(order, nextStatus)}
        >
          {order.status === 'confirmed' && '👨‍🍳 Mulai Masak'}
          {order.status === 'preparing' && '🍽 Tandai Siap'}
        </Button>
      )}

      {order.status === 'ready' && (
        <div className="text-center text-green-400 text-xs font-semibold py-1">
          ✅ Siap — tunggu kasir ambil
        </div>
      )}
    </div>
  );
}
