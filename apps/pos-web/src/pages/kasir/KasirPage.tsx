/**
 * KasirPage — Main POS screen.
 *
 * Layout (split-panel on desktop):
 *  LEFT  — Live order queue (all active orders from QR + POS)
 *  RIGHT — New order form (menu selection, cart, table picker, payment)
 *
 * Real-time: subscribes to room:kasir via Socket.io.
 * New orders and status updates from kitchen arrive here automatically.
 */
import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Plus, RefreshCw, Clock, ChefHat, Bell,
  CheckCircle2, XCircle, Search, ShoppingCart,
  Printer, CreditCard, Banknote, ChevronDown,
} from 'lucide-react';
import { orderApi, menuApi, tableApi, paymentApi, settingsApi, categoryApi } from '../../services/api';
import { usePosCartStore } from '../../store/posCartStore';
import { useAuthStore } from '../../store/authStore';
import { useSocket } from '../../hooks/useSocket';
import type { Order, Menu, Table, MenuCategory, Setting } from '../../types';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/Spinner';
import { formatRupiah, formatDate, ORDER_STATUS_LABEL } from '../../utils/format';
import { PrintReceipt } from '../kasir/PrintReceipt';

// ─────────────────────────────────────────────
// Status flow allowed from kasir side
// ─────────────────────────────────────────────
const NEXT_STATUS: Record<string, string | null> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: null,   // kitchen handles → ready
  ready: 'completed',
  completed: null,
  cancelled: null,
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  pending:   <Clock size={14} className="text-yellow-500" />,
  confirmed: <CheckCircle2 size={14} className="text-blue-500" />,
  preparing: <ChefHat size={14} className="text-purple-500" />,
  ready:     <Bell size={14} className="text-green-500" />,
  completed: <CheckCircle2 size={14} className="text-gray-400" />,
  cancelled: <XCircle size={14} className="text-red-400" />,
};

// ─────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────
export default function KasirPage() {
  const { user } = useAuthStore();
  const socketRef = useSocket(['room:kasir']);

  const [queue, setQueue] = useState<Order[]>([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showOrderDetail, setShowOrderDetail] = useState(false);
  const [showNewOrder, setShowNewOrder] = useState(false);

  // ── Fetch queue ──────────────────────────────
  const fetchQueue = useCallback(async () => {
    try {
      const res = await orderApi.getQueue();
      setQueue(res.data.data);
    } catch {
      toast.error('Gagal memuat antrian');
    } finally {
      setQueueLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  // ── Socket listeners ─────────────────────────
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    const onNew = () => { fetchQueue(); toast.success('🛎 Pesanan baru masuk!'); };
    const onStatus = () => fetchQueue();
    const onPayment = () => { fetchQueue(); toast.success('💳 Pembayaran dikonfirmasi'); };

    socket.on('order:new', onNew);
    socket.on('order:status_update', onStatus);
    socket.on('payment:confirmed', onPayment);
    socket.on('kitchen:order_ready', () => { fetchQueue(); toast.success('🍽 Pesanan siap disajikan!'); });

    return () => {
      socket.off('order:new', onNew);
      socket.off('order:status_update', onStatus);
      socket.off('payment:confirmed', onPayment);
    };
  }, [fetchQueue]);

  // ── Status update ─────────────────────────────
  const handleStatusUpdate = async (order: Order, newStatus: string) => {
    try {
      await orderApi.updateStatus(order.id, newStatus);
      toast.success(`Status → ${ORDER_STATUS_LABEL[newStatus]}`);
      fetchQueue();
    } catch {
      toast.error('Gagal update status');
    }
  };

  // ── Cancel order ──────────────────────────────
  const handleCancel = async (order: Order) => {
    if (!confirm(`Batalkan pesanan ${order.orderNumber}?`)) return;
    try {
      await orderApi.updateStatus(order.id, 'cancelled');
      toast.success('Pesanan dibatalkan');
      fetchQueue();
    } catch {
      toast.error('Gagal membatalkan pesanan');
    }
  };

  // ── Group queue by status ─────────────────────
  const active  = queue.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const done    = queue.filter((o) => ['completed', 'cancelled'].includes(o.status));

  return (
    <div className="flex h-full">
      {/* ── LEFT: Queue ─────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden border-r border-gray-200 bg-white">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h1 className="text-xl font-bold text-gray-800">Antrian Pesanan</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              {active.length} aktif · {done.length} selesai hari ini
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchQueue}
              className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"
              title="Refresh"
            >
              <RefreshCw size={16} />
            </button>
            <Button size="sm" onClick={() => setShowNewOrder(true)}>
              <Plus size={15} /> Order Baru
            </Button>
          </div>
        </div>

        {/* Queue list */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 scrollbar-thin">
          {queueLoading ? (
            <PageLoader />
          ) : active.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-gray-300">
              <CheckCircle2 size={48} />
              <p className="mt-3 text-sm">Tidak ada pesanan aktif</p>
            </div>
          ) : (
            active.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onDetail={() => { setSelectedOrder(order); setShowOrderDetail(true); }}
                onStatusUpdate={handleStatusUpdate}
                onCancel={handleCancel}
                onPay={() => { setSelectedOrder(order); setShowPayModal(true); }}
              />
            ))
          )}

          {done.length > 0 && (
            <details className="mt-4">
              <summary className="text-xs font-semibold text-gray-400 uppercase tracking-wider cursor-pointer select-none pb-2">
                Selesai / Dibatalkan ({done.length})
              </summary>
              <div className="space-y-2 mt-2">
                {done.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onDetail={() => { setSelectedOrder(order); setShowOrderDetail(true); }}
                    onStatusUpdate={handleStatusUpdate}
                    onCancel={handleCancel}
                    onPay={() => { setSelectedOrder(order); setShowPayModal(true); }}
                  />
                ))}
              </div>
            </details>
          )}
        </div>
      </div>

      {/* ── RIGHT: Stats strip ───────────────────── */}
      <div className="w-64 bg-gray-50 border-l border-gray-200 flex flex-col gap-4 p-4 overflow-y-auto">
        <h2 className="text-sm font-bold text-gray-600 uppercase tracking-wider">Ringkasan</h2>

        {[
          { label: 'Menunggu',    color: 'bg-yellow-50 border-yellow-200 text-yellow-700', status: 'pending' },
          { label: 'Dikonfirmasi', color: 'bg-blue-50 border-blue-200 text-blue-700',   status: 'confirmed' },
          { label: 'Dimasak',    color: 'bg-purple-50 border-purple-200 text-purple-700', status: 'preparing' },
          { label: 'Siap Saji',  color: 'bg-green-50 border-green-200 text-green-700', status: 'ready' },
        ].map(({ label, color, status }) => {
          const count = queue.filter((o) => o.status === status).length;
          return (
            <div key={status} className={`border rounded-xl p-3 ${color}`}>
              <p className="text-xs font-medium">{label}</p>
              <p className="text-3xl font-bold mt-1">{count}</p>
            </div>
          );
        })}

        <div className="border-t border-gray-200 pt-4 mt-2">
          <p className="text-xs text-gray-500 mb-1">Total pesanan hari ini</p>
          <p className="text-2xl font-bold text-gray-800">{queue.length}</p>
        </div>

        <div>
          <p className="text-xs text-gray-500 mb-1">Kasir aktif</p>
          <p className="text-sm font-semibold text-gray-700">{user?.name}</p>
        </div>
      </div>

      {/* ── MODALS ──────────────────────────────── */}
      {/* Order detail */}
      <Modal
        open={showOrderDetail}
        onClose={() => setShowOrderDetail(false)}
        title={`Detail — ${selectedOrder?.orderNumber}`}
        size="lg"
      >
        {selectedOrder && (
          <OrderDetailView
            order={selectedOrder}
            onClose={() => setShowOrderDetail(false)}
            onPay={() => { setShowOrderDetail(false); setShowPayModal(true); }}
            onRefresh={fetchQueue}
          />
        )}
      </Modal>

      {/* Payment */}
      <Modal
        open={showPayModal}
        onClose={() => setShowPayModal(false)}
        title="Proses Pembayaran"
        size="md"
      >
        {selectedOrder && (
          <PaymentModal
            order={selectedOrder}
            onSuccess={() => { setShowPayModal(false); fetchQueue(); }}
            onClose={() => setShowPayModal(false)}
          />
        )}
      </Modal>

      {/* New order */}
      <Modal
        open={showNewOrder}
        onClose={() => setShowNewOrder(false)}
        title="Order Baru (POS)"
        size="xl"
      >
        <NewOrderForm
          onSuccess={() => { setShowNewOrder(false); fetchQueue(); }}
          onClose={() => setShowNewOrder(false)}
        />
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
// OrderCard sub-component
// ─────────────────────────────────────────────
function OrderCard({
  order, onDetail, onStatusUpdate, onCancel, onPay,
}: {
  order: Order;
  onDetail: () => void;
  onStatusUpdate: (o: Order, s: string) => void;
  onCancel: (o: Order) => void;
  onPay: () => void;
}) {
  const next = NEXT_STATUS[order.status];
  const isDone = ['completed', 'cancelled'].includes(order.status);
  const isUnpaid = !order.payment || order.payment.status !== 'paid';

  return (
    <div
      className={`bg-white border rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer ${order.status === 'ready' ? 'border-green-300 ring-1 ring-green-200' : 'border-gray-100'}`}
      onClick={onDetail}
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            {STATUS_ICON[order.status]}
            <span className="font-bold text-gray-800 text-sm">{order.orderNumber}</span>
            <StatusBadge status={order.status} />
          </div>
          <p className="text-xs text-gray-400">
            {order.table ? `Meja ${order.table.tableNumber}` : 'Take-Away'}
            {' · '}
            {order.orderSource === 'qr_self_order' ? '📱 QR' : '🖥 POS'}
          </p>
        </div>
        <p className="text-xs text-gray-400">{formatDate(order.createdAt)}</p>
      </div>

      <div className="text-xs text-gray-500 mb-3">
        {order.orderItems.slice(0, 3).map((i) => (
          <span key={i.id}>{i.menuName} ×{i.quantity}{'  '}</span>
        ))}
        {order.orderItems.length > 3 && <span>+{order.orderItems.length - 3} lainnya</span>}
      </div>

      <div className="flex items-center justify-between">
        <span className="font-bold text-brand-500">{formatRupiah(Number(order.totalAmount))}</span>

        {/* Stop propagation on buttons so detail modal doesn't open */}
        <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
          {!isDone && order.status === 'pending' && (
            <Button size="sm" variant="danger" onClick={() => onCancel(order)}>Batal</Button>
          )}
          {!isDone && isUnpaid && (
            <Button size="sm" variant="secondary" onClick={onPay}>
              <CreditCard size={13} /> Bayar
            </Button>
          )}
          {next && (
            <Button size="sm" onClick={() => onStatusUpdate(order, next)}>
              → {ORDER_STATUS_LABEL[next]}
            </Button>
          )}
          {order.status === 'completed' && (
            <Button size="sm" variant="ghost" onClick={() => window.print()}>
              <Printer size={13} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// OrderDetailView
// ─────────────────────────────────────────────
function OrderDetailView({
  order, onClose, onPay, onRefresh,
}: {
  order: Order;
  onClose: () => void;
  onPay: () => void;
  onRefresh: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const isUnpaid = !order.payment || order.payment.status !== 'paid';
  const isDone = ['completed', 'cancelled'].includes(order.status);

  const handleStatus = async (status: string) => {
    setLoading(true);
    try {
      await orderApi.updateStatus(order.id, status);
      toast.success(`Status → ${ORDER_STATUS_LABEL[status]}`);
      onRefresh();
      onClose();
    } catch { toast.error('Gagal update status'); }
    finally { setLoading(false); }
  };

  const handlePrint = () => {
    const el = document.getElementById('receipt-print');
    if (el) { el.style.display = 'block'; window.print(); el.style.display = 'none'; }
  };

  return (
    <div className="p-6 space-y-4">
      {/* Header info */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        {[
          ['No. Pesanan', order.orderNumber],
          ['Sumber', order.orderSource === 'qr_self_order' ? '📱 QR Self-Order' : '🖥 POS Manual'],
          ['Tipe', order.orderType === 'dine_in' ? 'Dine-in' : 'Take-Away'],
          ['Meja', order.table?.tableNumber ?? '–'],
          ['Status', ''],
          ['Waktu', formatDate(order.createdAt)],
        ].map(([label, value], i) => (
          <div key={i} className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs text-gray-400 mb-1">{label}</p>
            {label === 'Status' ? <StatusBadge status={order.status} /> : <p className="font-semibold text-gray-700">{value}</p>}
          </div>
        ))}
      </div>

      {/* Items */}
      <div className="border border-gray-100 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-2 text-xs text-gray-500 font-semibold">Item</th>
              <th className="text-center px-4 py-2 text-xs text-gray-500 font-semibold">Qty</th>
              <th className="text-right px-4 py-2 text-xs text-gray-500 font-semibold">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {order.orderItems.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-2">
                  <p className="font-medium text-gray-700">{item.menuName}</p>
                  {item.notes && <p className="text-xs text-gray-400">{item.notes}</p>}
                </td>
                <td className="px-4 py-2 text-center text-gray-600">{item.quantity}</td>
                <td className="px-4 py-2 text-right font-medium">{formatRupiah(Number(item.subtotal))}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 text-sm">
            <tr>
              <td colSpan={2} className="px-4 py-2 text-gray-500">Subtotal</td>
              <td className="px-4 py-2 text-right">{formatRupiah(Number(order.subtotal))}</td>
            </tr>
            {Number(order.taxAmount) > 0 && (
              <tr>
                <td colSpan={2} className="px-4 py-2 text-gray-500">PPN 11%</td>
                <td className="px-4 py-2 text-right">{formatRupiah(Number(order.taxAmount))}</td>
              </tr>
            )}
            <tr className="font-bold text-base">
              <td colSpan={2} className="px-4 py-2">Total</td>
              <td className="px-4 py-2 text-right text-brand-500">{formatRupiah(Number(order.totalAmount))}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Notes */}
      {order.notes && (
        <div className="bg-yellow-50 border border-yellow-100 rounded-xl px-4 py-3 text-sm text-yellow-700">
          <span className="font-semibold">Catatan: </span>{order.notes}
        </div>
      )}

      {/* Payment status */}
      {order.payment && (
        <div className={`rounded-xl px-4 py-3 text-sm font-medium ${order.payment.status === 'paid' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
          Pembayaran: {order.payment.paymentMethod.toUpperCase()} —{' '}
          {order.payment.status === 'paid' ? '✅ Lunas' : '⏳ Belum dibayar'}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        {isUnpaid && !isDone && (
          <Button variant="success" onClick={onPay} className="flex-1">
            <CreditCard size={15} /> Proses Pembayaran
          </Button>
        )}
        {NEXT_STATUS[order.status] && (
          <Button
            loading={loading}
            onClick={() => handleStatus(NEXT_STATUS[order.status]!)}
            className="flex-1"
          >
            → {ORDER_STATUS_LABEL[NEXT_STATUS[order.status]!]}
          </Button>
        )}
        {order.status === 'completed' && (
          <Button variant="secondary" onClick={handlePrint}>
            <Printer size={15} /> Struk
          </Button>
        )}
      </div>

      {/* Hidden print area */}
      <div id="receipt-print" style={{ display: 'none' }}>
        <PrintReceipt order={order} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// PaymentModal
// ─────────────────────────────────────────────
function PaymentModal({
  order, onSuccess, onClose,
}: { order: Order; onSuccess: () => void; onClose: () => void }) {
  const [method, setMethod] = useState<'cash' | 'midtrans'>('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [loading, setLoading] = useState(false);
  const total = Number(order.totalAmount);
  const change = method === 'cash' && amountPaid ? Math.max(0, Number(amountPaid) - total) : 0;

  const handlePay = async () => {
    setLoading(true);
    try {
      if (method === 'cash') {
        // Make sure payment record exists first
        try { await paymentApi.initiate({ orderId: order.id, paymentMethod: 'cash' }); } catch { /* may already exist */ }
        await paymentApi.confirmCash(order.id, amountPaid ? Number(amountPaid) : undefined);
        toast.success(`Pembayaran cash diterima. Kembalian: ${formatRupiah(change)}`);
        onSuccess();
      } else {
        const res = await paymentApi.initiate({ orderId: order.id, paymentMethod: 'midtrans' });
        const { snapToken } = res.data.data;
        if (snapToken && (window as unknown as { snap?: { pay: (t: string, o: object) => void } }).snap) {
          (window as unknown as { snap: { pay: (t: string, o: object) => void } }).snap.pay(snapToken, {
            onSuccess: () => { toast.success('Pembayaran berhasil!'); onSuccess(); },
            onPending: () => { toast('Menunggu pembayaran...'); onClose(); },
            onError: () => toast.error('Pembayaran gagal'),
            onClose: onClose,
          });
        } else {
          toast.error('Midtrans Snap tidak tersedia. Cek konfigurasi client key.');
        }
        setLoading(false);
        return;
      }
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Gagal proses pembayaran');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-5">
      {/* Total */}
      <div className="bg-brand-50 rounded-2xl p-5 text-center">
        <p className="text-sm text-brand-600 font-medium mb-1">Total Tagihan</p>
        <p className="text-4xl font-bold text-brand-500">{formatRupiah(total)}</p>
        <p className="text-xs text-gray-400 mt-1">{order.orderNumber}</p>
      </div>

      {/* Method selector */}
      <div>
        <p className="text-sm font-semibold text-gray-700 mb-3">Metode Pembayaran</p>
        <div className="grid grid-cols-2 gap-3">
          {([
            { key: 'cash', label: 'Tunai', icon: <Banknote size={20} /> },
            { key: 'midtrans', label: 'QRIS / Digital', icon: <CreditCard size={20} /> },
          ] as const).map(({ key, label, icon }) => (
            <button
              key={key}
              onClick={() => setMethod(key)}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-colors ${method === key ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}
            >
              {icon}
              <span className="text-sm font-semibold">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Cash amount input */}
      {method === 'cash' && (
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Uang Diterima (opsional)
          </label>
          <input
            type="number"
            value={amountPaid}
            onChange={(e) => setAmountPaid(e.target.value)}
            placeholder={`Minimal ${formatRupiah(total)}`}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-300"
          />
          {change > 0 && (
            <div className="mt-2 bg-green-50 border border-green-100 rounded-xl px-4 py-2.5 text-sm text-green-700 font-semibold">
              Kembalian: {formatRupiah(change)}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-3 pt-1">
        <Button variant="secondary" onClick={onClose} className="flex-1">Batal</Button>
        <Button loading={loading} onClick={handlePay} className="flex-1">
          {method === 'cash' ? '✓ Konfirmasi Bayar' : '📱 Buka Midtrans'}
        </Button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// NewOrderForm — POS manual order
// ─────────────────────────────────────────────
function NewOrderForm({ onSuccess, onClose }: { onSuccess: () => void; onClose: () => void }) {
  const cart = usePosCartStore();
  const [menus, setMenus] = useState<Menu[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [settings, setSettings] = useState<Setting[]>([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      menuApi.getAll(true),
      categoryApi.getAll(),
      tableApi.getAll(),
      settingsApi.getAll(),
    ]).then(([m, c, t, s]) => {
      setMenus(m.data.data);
      setCategories(c.data.data);
      setTables(t.data.data.filter((tb: Table) => tb.status !== 'occupied'));
      setSettings(s.data.data);
    }).catch(() => toast.error('Gagal memuat data menu'));
  }, []);

  const taxEnabled = settings.find((s) => s.key === 'tax_enabled')?.value === 'true';
  const taxRate = parseFloat(settings.find((s) => s.key === 'tax_rate')?.value ?? '0.11');
  const subtotal = cart.getSubtotal();
  const tax = taxEnabled ? subtotal * taxRate : 0;
  const total = subtotal + tax;

  const filteredMenus = menus
    .filter((m) => activeCategory === 'all' || m.category.id === activeCategory)
    .filter((m) => !search || m.name.toLowerCase().includes(search.toLowerCase()));

  const handleSubmit = async () => {
    if (cart.items.length === 0) { toast.error('Tambahkan item terlebih dahulu'); return; }
    if (cart.orderType === 'dine_in' && !cart.selectedTableId) { toast.error('Pilih meja terlebih dahulu'); return; }

    setLoading(true);
    try {
      const payload = {
        orderSource: 'pos_manual',
        orderType: cart.orderType,
        tableId: cart.selectedTableId ?? undefined,
        customerName: cart.customerName || undefined,
        notes: cart.notes || undefined,
        items: cart.items.map((i) => ({ menuId: i.menuId, quantity: i.quantity, notes: i.notes })),
      };
      const res = await orderApi.create(payload);
      const orderId = res.data.data.id;

      // Initiate cash payment record automatically for POS
      await paymentApi.initiate({ orderId, paymentMethod: 'cash' });

      toast.success('Pesanan berhasil dibuat!');
      cart.clearCart();
      onSuccess();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Gagal membuat pesanan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[75vh]">
      {/* Menu picker */}
      <div className="flex-1 flex flex-col border-r border-gray-100 overflow-hidden">
        {/* Search */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-2 bg-gray-100 rounded-xl px-3 py-2">
            <Search size={15} className="text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari menu…" className="flex-1 text-sm bg-transparent outline-none" />
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 px-4 py-2 overflow-x-auto border-b border-gray-100">
          <CategoryTab active={activeCategory === 'all'} onClick={() => setActiveCategory('all')}>Semua</CategoryTab>
          {categories.map((c) => (
            <CategoryTab key={c.id} active={activeCategory === c.id} onClick={() => setActiveCategory(c.id)}>{c.name}</CategoryTab>
          ))}
        </div>

        {/* Items grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-3 content-start scrollbar-thin">
          {filteredMenus.map((menu) => (
            <button
              key={menu.id}
              onClick={() => cart.addItem(menu)}
              className="bg-white border border-gray-100 rounded-2xl p-3 text-left hover:border-brand-300 hover:shadow-sm transition-all active:scale-95"
            >
              {menu.imageUrl ? (
                <img src={menu.imageUrl} alt={menu.name} className="w-full h-24 object-cover rounded-xl mb-2" />
              ) : (
                <div className="w-full h-24 bg-gray-100 rounded-xl mb-2 flex items-center justify-center text-2xl">🍽️</div>
              )}
              <p className="text-xs font-semibold text-gray-700 line-clamp-2 leading-tight">{menu.name}</p>
              <p className="text-brand-500 font-bold text-sm mt-1">{formatRupiah(Number(menu.price))}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Cart + options */}
      <div className="w-72 flex flex-col bg-gray-50 overflow-hidden">
        {/* Order type toggle */}
        <div className="p-3 border-b border-gray-200 flex gap-2">
          {(['dine_in', 'take_away'] as const).map((t) => (
            <button
              key={t}
              onClick={() => cart.setOrderType(t)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors ${cart.orderType === t ? 'bg-brand-500 text-white' : 'bg-white text-gray-500 border border-gray-200'}`}
            >
              {t === 'dine_in' ? '🪑 Dine-in' : '🥡 Take-Away'}
            </button>
          ))}
        </div>

        {/* Table picker or customer name */}
        <div className="px-3 py-2 border-b border-gray-200">
          {cart.orderType === 'dine_in' ? (
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Meja</label>
              <select
                value={cart.selectedTableId ?? ''}
                onChange={(e) => cart.setTableId(e.target.value || null)}
                className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-brand-300"
              >
                <option value="">Pilih meja…</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>Meja {t.tableNumber}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Nama Pelanggan</label>
              <input
                value={cart.customerName}
                onChange={(e) => cart.setCustomerName(e.target.value)}
                placeholder="Nama (opsional)"
                className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-brand-300"
              />
            </div>
          )}
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2 scrollbar-thin">
          {cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-gray-300 text-sm">
              <ShoppingCart size={32} />
              <p className="mt-2">Keranjang kosong</p>
            </div>
          ) : (
            cart.items.map((item) => (
              <div key={item.menuId} className="bg-white rounded-xl p-2.5 flex items-center gap-2 shadow-sm">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-700 truncate">{item.name}</p>
                  <p className="text-xs text-brand-500">{formatRupiah(item.price)}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => cart.updateQty(item.menuId, item.quantity - 1)} className="w-6 h-6 rounded-full bg-gray-100 text-xs font-bold flex items-center justify-center">−</button>
                  <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                  <button onClick={() => cart.updateQty(item.menuId, item.quantity + 1)} className="w-6 h-6 rounded-full bg-brand-500 text-white text-xs font-bold flex items-center justify-center">+</button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Totals + submit */}
        <div className="p-3 border-t border-gray-200 bg-white space-y-2">
          <div className="flex justify-between text-xs text-gray-500">
            <span>Subtotal</span><span>{formatRupiah(subtotal)}</span>
          </div>
          {taxEnabled && (
            <div className="flex justify-between text-xs text-gray-500">
              <span>PPN {Math.round(taxRate * 100)}%</span><span>{formatRupiah(tax)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-gray-800">
            <span>Total</span><span className="text-brand-500">{formatRupiah(total)}</span>
          </div>
          <Button fullWidth loading={loading} onClick={handleSubmit} disabled={cart.items.length === 0}>
            Buat Pesanan
          </Button>
          <Button fullWidth variant="ghost" size="sm" onClick={() => { cart.clearCart(); onClose(); }}>
            Batal
          </Button>
        </div>
      </div>
    </div>
  );
}

function CategoryTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex-none px-3 py-1 rounded-full text-xs font-semibold transition-colors ${active ? 'bg-brand-500 text-white' : 'bg-white text-gray-500 border border-gray-200 hover:border-brand-300'}`}
    >
      {children}
    </button>
  );
}
