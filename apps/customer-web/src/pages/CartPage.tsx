/**
 * CartPage — Shows cart contents and checkout form.
 * Themed for KopiLuvium Pamulang (navy + gold).
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Trash2, ShoppingBag, AlertCircle, Coffee } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { orderApi, paymentApi, settingsApi } from '../services/api';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { formatRupiah } from '../utils/format';
import type { Setting } from '../types';

type SnapWindow = Window & {
  snap?: {
    pay: (token: string, options: {
      onSuccess: () => void;
      onPending: () => void;
      onError: () => void;
      onClose: () => void;
    }) => void;
  };
};

export default function CartPage() {
  const navigate = useNavigate();
  const {
    items, removeItem, updateQuantity, clearCart,
    getTotal, sessionToken, sessionTableNumber,
    addOrderToHistory,
  } = useCartStore();

  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'midtrans'>('cash');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<Setting[]>([]);

  useEffect(() => {
    settingsApi.getAll().then((r) => setSettings(r.data.data)).catch(() => {});
  }, []);

  const taxEnabled = settings.find((s) => s.key === 'tax_enabled')?.value === 'true';
  const taxRate    = parseFloat(settings.find((s) => s.key === 'tax_rate')?.value ?? '0.11');
  const subtotal   = getTotal();
  const tax        = taxEnabled ? subtotal * taxRate : 0;
  const total      = subtotal + tax;

  const handleOrder = async () => {
    setError('');
    if (!sessionToken) {
      setError('Sesi QR tidak ditemukan. Silakan scan ulang QR code.');
      return;
    }
    if (items.length === 0) return;

    setLoading(true);
    try {
      const orderRes = await orderApi.create({
        sessionToken,
        orderSource: 'qr_self_order',
        orderType:   'dine_in',
        notes,
        items: items.map((i) => ({
          menuId:   i.menuId,
          quantity: i.quantity,
          notes:    i.notes,
        })),
      });
      const orderId = orderRes.data.data.id;

      // Simpan ke history lokal sebelum apapun
      addOrderToHistory(orderId);

      const payRes  = await paymentApi.initiate({ orderId, paymentMethod });
      const payData = payRes.data.data;

      if (paymentMethod === 'midtrans') {
        const snapToken  = payData?.payment?.snapToken ?? payData?.snapToken;
        const isMockToken = snapToken?.startsWith('mock-snap-token-');

        if (isMockToken) {
          try { await fetch(`/api/payments/mock-pay-json/${orderId}`); } catch { /* ignore */ }
          clearCart();
          navigate(`/order/${orderId}/status`);
          return;
        }

        const snapWindow = window as unknown as SnapWindow;
        if (snapToken && snapWindow.snap) {
          snapWindow.snap.pay(snapToken, {
            onSuccess: () => { clearCart(); navigate(`/order/${orderId}/status`); },
            onPending: () => { navigate(`/order/${orderId}/status`); },
            onError:   () => { setError('Pembayaran gagal. Silakan coba metode lain.'); setLoading(false); },
            onClose:   () => { setLoading(false); navigate(`/order/${orderId}/status`); },
          });
          return;
        }

        if (!snapToken) {
          setError('Gagal mendapatkan token pembayaran. Coba lagi.');
          setLoading(false);
          return;
        }

        setError('Midtrans Snap belum siap. Pastikan koneksi internet stabil lalu muat ulang halaman.');
        setLoading(false);
        return;
      }

      clearCart();
      navigate(`/order/${orderId}/status`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Gagal membuat pesanan. Coba lagi.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // ── Empty state ────────────────────────────────────────────────
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-cream-100">
        {/* Header */}
        <div
          className="header-gradient px-4 py-4 flex items-center gap-3"
          style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
        >
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-1 rounded-xl active:bg-white/10 text-white"
          >
            <ChevronLeft size={22} />
          </button>
          <h1 className="text-lg font-bold text-white">Keranjang</h1>
        </div>
        <EmptyState
          icon={<ShoppingBag size={36} />}
          title="Keranjang kosong"
          description="Tambahkan menu dari halaman daftar menu"
        />
        <div className="px-4 pb-8">
          <Button fullWidth onClick={() => navigate(-1)}>Kembali ke Menu</Button>
        </div>
      </div>
    );
  }

  // ── Main cart ──────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen bg-cream-100"
      style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom))' }}
    >
      {/* ── Sticky header ─────────────────────────────────── */}
      <div
        className="header-gradient px-4 py-4 flex items-center gap-3 sticky top-0 z-20"
        style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
      >
        <button
          onClick={() => navigate(-1)}
          className="p-2 -ml-1 rounded-xl active:bg-white/10 transition-colors text-white"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="flex-1">
          <h1 className="text-lg font-bold text-white">Keranjang</h1>
          {sessionTableNumber && (
            <p className="text-xs text-white/60 leading-tight">Meja {sessionTableNumber}</p>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-gold-300">
          <Coffee size={15} />
          <span className="text-xs font-bold tracking-widest uppercase">KopiLuvium</span>
        </div>
      </div>

      <div className="px-4 py-4 space-y-3 max-w-lg mx-auto">

        {/* ── Error banner ──────────────────────────────── */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-2xl px-4 py-3 flex items-start gap-2 text-sm">
            <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* ── Cart items ────────────────────────────────── */}
        {items.map((item) => (
          <div
            key={item.menuId}
            className="bg-white rounded-2xl p-4 flex items-center gap-3 shadow-sm border border-cream-200"
          >
            {item.imageUrl && (
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-bold text-brand-500 text-sm leading-tight truncate">{item.name}</p>
              <p className="text-gold-600 text-sm font-extrabold mt-0.5">{formatRupiah(item.price)}</p>
              <p className="text-gray-400 text-xs mt-0.5">{formatRupiah(item.price * item.quantity)}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => updateQuantity(item.menuId, item.quantity - 1)}
                className="w-8 h-8 rounded-full bg-cream-200 flex items-center justify-center font-bold text-brand-500 text-lg active:bg-cream-300 transition-colors"
              >−</button>
              <span className="w-5 text-center text-sm font-extrabold tabular-nums text-brand-500">{item.quantity}</span>
              <button
                onClick={() => updateQuantity(item.menuId, item.quantity + 1)}
                className="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center font-bold text-white text-lg active:bg-brand-600 transition-colors"
              >+</button>
              <button
                onClick={() => removeItem(item.menuId)}
                className="ml-1 p-1.5 text-red-400 active:text-red-600 rounded-lg transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}

        {/* ── Catatan ───────────────────────────────────── */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-cream-200">
          <label className="block text-sm font-bold text-brand-500 mb-2">
            Catatan untuk Dapur{' '}
            <span className="font-normal text-gray-400">(opsional)</span>
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Misal: tidak pakai kecap, ekstra sambal..."
            className="w-full text-sm border border-cream-200 rounded-xl px-3 py-2.5 resize-none outline-none focus:ring-2 focus:ring-brand-300 transition bg-cream-50"
          />
        </div>

        {/* ── Metode Pembayaran ──────────────────────────── */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-cream-200">
          <p className="text-sm font-bold text-brand-500 mb-3">Metode Pembayaran</p>
          <div className="grid grid-cols-2 gap-2">
            {([
              { key: 'cash',     label: '💵 Bayar di Kasir' },
              { key: 'midtrans', label: '📱 Bayar via QRIS' },
            ] as const).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setPaymentMethod(key)}
                className={`py-3.5 px-2 rounded-xl border-2 text-sm font-semibold transition-all active:scale-95 ${
                  paymentMethod === key
                    ? 'border-brand-500 bg-brand-50 text-brand-600'
                    : 'border-cream-200 text-gray-500 hover:border-brand-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-2 text-center">
            {paymentMethod === 'midtrans'
              ? 'Popup QRIS / e-wallet akan muncul setelah menekan tombol Pesan'
              : 'Bayar langsung ke kasir setelah pesanan selesai'}
          </p>
        </div>

        {/* ── Rincian Harga ─────────────────────────────── */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-cream-200 space-y-2 text-sm">
          <div className="flex justify-between text-gray-500">
            <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} item)</span>
            <span>{formatRupiah(subtotal)}</span>
          </div>
          {taxEnabled && (
            <div className="flex justify-between text-gray-500">
              <span>PPN {Math.round(taxRate * 100)}%</span>
              <span>{formatRupiah(tax)}</span>
            </div>
          )}
          <div className="border-t border-cream-200 pt-2.5 flex justify-between font-extrabold text-brand-500 text-base">
            <span>Total</span>
            <span className="text-gold-600">{formatRupiah(total)}</span>
          </div>
        </div>
      </div>

      {/* ── Fixed CTA ──────────────────────────────────────── */}
      <div
        className="fixed bottom-0 left-0 right-0 bg-white border-t border-cream-200 px-4 pt-3 shadow-xl"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-lg mx-auto">
          <button
            disabled={loading}
            onClick={handleOrder}
            className="w-full header-gradient text-white rounded-2xl py-4 px-6 flex items-center justify-between font-bold text-base shadow-lg active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            <span>{loading ? 'Memproses...' : 'Pesan Sekarang'}</span>
            <span className="text-gold-300 font-extrabold">{formatRupiah(total)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
