/**
 * OrderStatusPage — Real-time order tracking after placing order.
 * URL: /order/:orderId/status
 * Themed for KopiLuvium Pamulang (navy + gold).
 */
import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, ChefHat, Bell, XCircle, ReceiptText, Coffee } from 'lucide-react';
import { orderApi } from '../services/api';
import { useCartStore } from '../store/cartStore';
import { useSocket } from '../hooks/useSocket';
import type { Order } from '../types';
import { PageLoader } from '../components/ui/Spinner';
import { Button } from '../components/ui/Button';
import { formatRupiah, ORDER_STATUS_LABEL } from '../utils/format';

const STATUS_STEPS = ['pending', 'confirmed', 'preparing', 'ready', 'completed'];

const STATUS_ICON: Record<string, React.ReactNode> = {
  pending:   <Clock      size={36} className="text-gold-400" />,
  confirmed: <CheckCircle2 size={36} className="text-blue-400" />,
  preparing: <ChefHat   size={36} className="text-gold-400" />,
  ready:     <Bell       size={36} className="text-green-400" />,
  completed: <CheckCircle2 size={36} className="text-green-400" />,
  cancelled: <XCircle   size={36} className="text-red-400" />,
};

export default function OrderStatusPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { sessionTableId } = useCartStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const socketRef = useSocket(sessionTableId ? `room:table:${sessionTableId}` : undefined);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchOrder = async () => {
    if (!orderId) return;
    const res = await orderApi.get(orderId);
    setOrder(res.data.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchOrder();
    pollRef.current = setInterval(fetchOrder, 3000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [orderId]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    const handleStatusUpdate = (data: { orderId: string; status: string }) => {
      if (data.orderId === orderId) {
        setOrder((prev) => prev ? { ...prev, status: data.status } : prev);
      }
    };
    socket.on('order:status_update', handleStatusUpdate);
    socket.on('payment:confirmed', ({ orderId: oid }: { orderId: string }) => {
      if (oid === orderId) fetchOrder();
    });
    return () => { socket.off('order:status_update', handleStatusUpdate); };
  }, [orderId]);

  if (loading) return <PageLoader />;
  if (!order) return (
    <div className="min-h-screen bg-cream-100 flex items-center justify-center text-gray-400">
      Pesanan tidak ditemukan
    </div>
  );

  const currentStepIdx = STATUS_STEPS.indexOf(order.status);
  const isCancelled = order.status === 'cancelled';

  return (
    <div className="min-h-screen bg-cream-100 pb-10">

      {/* ── Header ─────────────────────────────────────── */}
      <div className={`px-4 pb-8 text-white ${isCancelled ? 'bg-red-600' : 'header-gradient'}`}
           style={{ paddingTop: 'max(2.5rem, env(safe-area-inset-top))' }}>
        {/* Top branding */}
        <div className="flex items-center justify-center gap-1.5 text-gold-300 mb-5">
          <Coffee size={14} />
          <span className="text-xs font-bold tracking-widest uppercase">KopiLuvium</span>
        </div>
        {/* Status icon + label */}
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mb-3 border border-white/20">
            {STATUS_ICON[order.status]}
          </div>
          <h1 className="text-2xl font-extrabold text-center">
            {ORDER_STATUS_LABEL[order.status] ?? order.status}
          </h1>
          <p className="text-white/60 text-sm mt-1 font-mono">#{order.orderNumber}</p>
        </div>
      </div>

      <div className="px-4 max-w-lg mx-auto">

        {/* ── Progress stepper ──────────────────────────── */}
        {!isCancelled && (
          <div className="bg-white -mt-4 rounded-2xl shadow-sm p-5 border border-cream-200 mb-3">
            <div className="flex items-center">
              {STATUS_STEPS.filter((s) => s !== 'cancelled').map((step, idx, arr) => (
                <div key={step} className="flex-1 flex flex-col items-center relative">
                  {/* connector line */}
                  {idx < arr.length - 1 && (
                    <div className={`absolute top-4 left-1/2 w-full h-0.5 -translate-y-1/2 ${idx < currentStepIdx ? 'bg-brand-500' : 'bg-gray-200'}`} />
                  )}
                  <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                    idx < currentStepIdx
                      ? 'bg-brand-500 border-brand-500 text-white'
                      : idx === currentStepIdx
                        ? 'bg-gold-400 border-gold-400 text-brand-800'
                        : 'bg-white border-gray-200 text-gray-300'
                  }`}>
                    {idx < currentStepIdx ? '✓' : idx + 1}
                  </div>
                  <p className={`text-[9px] mt-1 text-center leading-tight ${
                    idx <= currentStepIdx ? 'text-brand-500 font-semibold' : 'text-gray-300'
                  }`}>
                    {ORDER_STATUS_LABEL[step]?.split(' ')[0]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Order items ───────────────────────────────── */}
        <div className="mt-3 bg-white rounded-2xl shadow-sm p-4 border border-cream-200">
          <div className="flex items-center gap-2 mb-3">
            <ReceiptText size={17} className="text-brand-400" />
            <h2 className="font-bold text-brand-500">Detail Pesanan</h2>
          </div>
          <div className="space-y-2 text-sm">
            {order.orderItems.map((item) => (
              <div key={item.id} className="flex justify-between text-gray-600">
                <span>{item.menuName} ×{item.quantity}</span>
                <span className="font-semibold">{formatRupiah(Number(item.subtotal))}</span>
              </div>
            ))}
            <div className="border-t border-cream-200 pt-2 mt-2 space-y-1">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal</span>
                <span>{formatRupiah(Number(order.subtotal))}</span>
              </div>
              {Number(order.taxAmount) > 0 && (
                <div className="flex justify-between text-gray-400">
                  <span>PPN 11%</span>
                  <span>{formatRupiah(Number(order.taxAmount))}</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-brand-500 text-base pt-1">
                <span>Total</span>
                <span className="text-gold-600">{formatRupiah(Number(order.totalAmount))}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Payment info ──────────────────────────────── */}
        {order.payment && (
          <div className="mt-3 bg-white rounded-2xl shadow-sm p-4 text-sm border border-cream-200">
            <p className="font-bold text-brand-500 mb-2">Pembayaran</p>
            <div className="flex justify-between text-gray-500">
              <span>Metode</span>
              <span className="font-semibold capitalize">
                {order.payment.paymentMethod === 'midtrans' ? 'QRIS / Digital' : 'Tunai di Kasir'}
              </span>
            </div>
            <div className="flex justify-between text-gray-500 mt-1">
              <span>Status</span>
              <span className={`font-bold ${order.payment.status === 'paid' ? 'text-green-600' : 'text-gold-600'}`}>
                {order.payment.status === 'paid' ? '✓ Sudah Bayar' : '⏳ Belum Bayar'}
              </span>
            </div>
            {order.payment.status !== 'paid' && order.payment.paymentMethod === 'cash' && (
              <p className="text-gray-400 text-xs mt-2 bg-cream-100 rounded-xl px-3 py-2">
                Silakan bayar ke kasir saat pesanan selesai.
              </p>
            )}
          </div>
        )}

        {/* ── CTA ──────────────────────────────────────── */}
        <div className="mt-6">
          <button
            onClick={() => navigate(-1)}
            className="w-full bg-white border-2 border-brand-500 text-brand-500 font-bold rounded-2xl py-4 active:scale-[0.98] transition-transform"
          >
            Kembali ke Menu
          </button>
        </div>
      </div>
    </div>
  );
}
