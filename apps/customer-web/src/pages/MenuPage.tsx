/**
 * MenuPage — Main ordering page loaded after QR scan.
 * URL: /menu?token=<sessionToken>
 *
 * Themed for KopiLuvium Pamulang:
 *  - Navy header with logo/branding
 *  - Gold accent for prices & CTA
 *  - Cream background
 *  - Section-based menu grouped by category
 */
import { useEffect, useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, MapPin, AlertCircle, Coffee, ChevronRight, ReceiptText } from 'lucide-react';
import { qrApi, menuApi, settingsApi } from '../services/api';
import { useCartStore } from '../store/cartStore';
import type { Menu, MenuCategory, Setting } from '../types';
import { PageLoader } from '../components/ui/Spinner';
import { formatRupiah } from '../utils/format';

export default function MenuPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const { setSession, addItem, getItemCount, getTotal, items, sessionToken, orderHistory } = useCartStore();

  const [sessionError, setSessionError] = useState<string | null>(null);
  const [tableNumber, setTableNumber] = useState<string>('');
  const [menus, setMenus] = useState<Menu[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [settings, setSettings] = useState<Setting[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const taxEnabled = settings.find((s) => s.key === 'tax_enabled')?.value === 'true';
  const taxRate = parseFloat(settings.find((s) => s.key === 'tax_rate')?.value ?? '0.11');

  useEffect(() => {
    async function init() {
      if (token && token !== sessionToken) {
        try {
          const res = await qrApi.validate(token);
          const { table } = res.data.data;
          setSession(token, table.tableNumber, table.id);
          setTableNumber(table.tableNumber);
        } catch (err: unknown) {
          const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'QR tidak valid';
          setSessionError(msg);
          setLoading(false);
          return;
        }
      } else if (sessionToken) {
        try {
          const res = await qrApi.validate(sessionToken);
          setTableNumber(res.data.data.table.tableNumber);
        } catch {
          setSessionError('Sesi QR sudah berakhir. Minta staf untuk generate QR baru.');
          setLoading(false);
          return;
        }
      } else {
        setSessionError('Silakan scan QR code di meja kamu terlebih dahulu.');
        setLoading(false);
        return;
      }

      const [menuRes, catRes, settingsRes] = await Promise.all([
        menuApi.getAll(),
        menuApi.getCategories(),
        settingsApi.getAll(),
      ]);
      setMenus(menuRes.data.data);
      setCategories(catRes.data.data);
      setSettings(settingsRes.data.data);
      setLoading(false);
    }
    init();
  }, [token, sessionToken, setSession]);

  const filteredMenus = useMemo(() => {
    let list = menus;
    if (activeCategory !== 'all') list = list.filter((m) => m.category.id === activeCategory);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter((m) => m.name.toLowerCase().includes(q) || m.description?.toLowerCase().includes(q));
    }
    return list;
  }, [menus, activeCategory, searchQuery]);

  // Group menus by category for section display (when showing all, no search)
  const groupedMenus = useMemo(() => {
    if (activeCategory !== 'all' || searchQuery) return null;
    const groups: { category: MenuCategory; items: Menu[] }[] = [];
    for (const cat of categories) {
      const catItems = menus.filter((m) => m.category.id === cat.id);
      if (catItems.length > 0) groups.push({ category: cat, items: catItems });
    }
    return groups;
  }, [menus, categories, activeCategory, searchQuery]);

  const subtotal = getTotal();
  const tax = taxEnabled ? subtotal * taxRate : 0;
  const total = subtotal + tax;
  const itemCount = getItemCount();

  // ── Early returns AFTER all hooks ──────────────────────────────
  if (loading) return <PageLoader />;

  if (sessionError) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} className="text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-brand-500 mb-2">QR Tidak Valid</h2>
          <p className="text-gray-500 text-sm">{sessionError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 pb-32 max-w-lg mx-auto">

      {/* ── Header ─────────────────────────────────────────── */}
      <div
        className="header-gradient text-white px-5 pb-8"
        style={{ paddingTop: 'max(2.5rem, env(safe-area-inset-top))' }}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5">
            <MapPin size={13} className="text-gold-300" />
            <span className="text-xs font-semibold text-white/90">Meja {tableNumber}</span>
          </div>
          <div className="flex items-center gap-1.5 text-gold-300">
            <Coffee size={16} />
            <span className="text-xs font-bold tracking-widest uppercase text-gold-300">KopiLuvium</span>
          </div>
        </div>

        {/* Brand */}
        <div className="mb-1">
          <h1 className="text-3xl font-extrabold tracking-tight leading-none">Menu Warga</h1>
          <p className="text-white/60 text-sm mt-1 font-medium">Kopiluvium Pamulang</p>
        </div>

        {/* Tombol riwayat pesanan */}
        {orderHistory.length > 0 && (
          <button
            onClick={() => navigate('/my-orders')}
            className="mt-3 w-full flex items-center justify-between bg-white/10 border border-white/20 rounded-2xl px-4 py-2.5 active:bg-white/20 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <ReceiptText size={16} className="text-gold-300" />
              <span className="text-sm font-semibold text-white">Pesanan Saya</span>
              <span className="bg-gold-400 text-brand-900 text-xs font-extrabold rounded-full px-2 py-0.5">
                {orderHistory.length}
              </span>
            </div>
            <ChevronRight size={16} className="text-white/50" />
          </button>
        )}

        {/* Gold divider */}
        <div className="flex items-center gap-2 mt-3">
          <div className="h-0.5 w-8 bg-gold-400 rounded-full" />
          <div className="h-0.5 flex-1 bg-white/10 rounded-full" />
        </div>
      </div>

      {/* ── Search bar ─────────────────────────────────────── */}
      <div className="px-4 -mt-5 mb-4 z-10 relative">
        <div className="bg-white rounded-2xl shadow-md flex items-center gap-3 px-4 py-3 border border-white/80">
          <Search size={17} className="text-brand-300 flex-none" />
          <input
            type="text"
            placeholder="Cari menu favorit kamu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 text-sm outline-none text-gray-700 placeholder:text-gray-400 bg-transparent"
          />
        </div>
      </div>

      {/* ── Category filter tabs ────────────────────────────── */}
      <div className="flex gap-2 px-4 overflow-x-auto pb-3 mb-1 scrollbar-none">
        <CategoryTab
          label="Semua"
          active={activeCategory === 'all'}
          onClick={() => setActiveCategory('all')}
        />
        {categories.map((cat) => (
          <CategoryTab
            key={cat.id}
            label={cat.name}
            active={activeCategory === cat.id}
            onClick={() => setActiveCategory(cat.id)}
          />
        ))}
      </div>

      {/* ── Menu content ───────────────────────────────────── */}
      <div className="px-4">
        {groupedMenus ? (
          /* Grouped by section */
          groupedMenus.map(({ category, items: catItems }) => (
            <div key={category.id} className="mb-6">
              {/* Section header */}
              <div className="flex items-center gap-3 mb-3">
                <div className="h-5 w-1 bg-gold-400 rounded-full" />
                <h2 className="text-base font-bold text-brand-500 uppercase tracking-wide">{category.name}</h2>
                <div className="h-px flex-1 bg-brand-100" />
              </div>
              <div className="space-y-3">
                {catItems.map((menu) => (
                  <MenuCard
                    key={menu.id}
                    menu={menu}
                    onAdd={() =>
                      addItem({ menuId: menu.id, name: menu.name, price: Number(menu.price), imageUrl: menu.imageUrl })
                    }
                  />
                ))}
              </div>
            </div>
          ))
        ) : filteredMenus.length === 0 ? (
          <div className="text-center py-16">
            <Coffee size={40} className="text-brand-200 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">Menu tidak ditemukan</p>
            <p className="text-gray-300 text-sm mt-1">Coba kata kunci lain</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMenus.map((menu) => (
              <MenuCard
                key={menu.id}
                menu={menu}
                onAdd={() =>
                  addItem({ menuId: menu.id, name: menu.name, price: Number(menu.price), imageUrl: menu.imageUrl })
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Sticky cart bar ────────────────────────────────── */}
      {itemCount > 0 && (
        <div
          className="fixed bottom-0 left-0 right-0"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <div className="max-w-lg mx-auto px-4 pt-2">
            <button
              onClick={() => navigate('/cart')}
              className="w-full header-gradient text-white rounded-2xl px-5 py-4 flex items-center justify-between font-bold shadow-xl active:scale-[0.98] transition-transform border border-white/10"
            >
              <div className="flex items-center gap-3">
                <span className="badge-gold text-brand-800 rounded-full w-7 h-7 flex items-center justify-center text-sm font-extrabold">
                  {itemCount}
                </span>
                <span className="text-base">Lihat Keranjang</span>
              </div>
              <div className="flex items-center gap-1 text-gold-300">
                <span className="font-extrabold">{formatRupiah(total)}</span>
                <ChevronRight size={18} />
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Category Tab ────────────────────────────────────────────── */
function CategoryTab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex-none px-4 py-2 rounded-full text-sm font-semibold transition-all active:scale-95 ${
        active
          ? 'bg-brand-500 text-white shadow-md'
          : 'bg-white text-brand-400 border border-brand-100 hover:border-brand-300'
      }`}
    >
      {label}
    </button>
  );
}

/* ─── Menu Card ───────────────────────────────────────────────── */
function MenuCard({ menu, onAdd }: { menu: Menu; onAdd: () => void }) {
  const [qty, setQty] = useState(0);
  const items = useCartStore((s) => s.items);

  useEffect(() => {
    const cartItem = items.find((i) => i.menuId === menu.id);
    setQty(cartItem?.quantity ?? 0);
  }, [items, menu.id]);

  const { updateQuantity } = useCartStore();

  return (
    <div className="bg-white rounded-2xl shadow-sm overflow-hidden flex gap-3 p-3 border border-cream-200 active:shadow-md transition-shadow">
      {/* Image / placeholder */}
      {menu.imageUrl ? (
        <img src={menu.imageUrl} alt={menu.name} className="w-24 h-24 rounded-xl object-cover flex-none" />
      ) : (
        <div className="w-24 h-24 rounded-xl bg-cream-200 flex-none flex items-center justify-center text-3xl">
          🍽️
        </div>
      )}

      {/* Info */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-brand-500 text-sm leading-tight">{menu.name}</h3>
          {menu.description && (
            <p className="text-gray-400 text-xs mt-0.5 leading-tight line-clamp-2">{menu.description}</p>
          )}
        </div>

        <div className="flex items-center justify-between mt-2">
          <span className="text-gold-600 font-extrabold text-base">{formatRupiah(Number(menu.price))}</span>

          {/* Quantity control */}
          {qty === 0 ? (
            <button
              onClick={onAdd}
              className="bg-brand-500 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold text-lg leading-none active:scale-90 transition-transform shadow-sm"
            >
              +
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateQuantity(menu.id, qty - 1)}
                className="bg-cream-200 text-brand-500 rounded-full w-8 h-8 flex items-center justify-center font-bold text-lg active:scale-90 transition-transform"
              >
                −
              </button>
              <span className="text-sm font-extrabold w-5 text-center text-brand-500">{qty}</span>
              <button
                onClick={() => updateQuantity(menu.id, qty + 1)}
                className="bg-brand-500 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold text-lg active:scale-90 transition-transform"
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
