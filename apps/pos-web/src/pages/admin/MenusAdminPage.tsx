/**
 * MenusAdminPage — Full CRUD for menu categories and menu items.
 *
 * Layout:
 *  - Top tabs: "Menu Items" | "Kategori"
 *  - Table view with search + category filter
 *  - Create / Edit via modal form with image upload
 */
import { useEffect, useState, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Plus, Pencil, Trash2, Search, ImageOff,
  ToggleLeft, ToggleRight, ChevronDown,
} from 'lucide-react';
import { menuApi, categoryApi } from '../../services/api';
import type { Menu, MenuCategory } from '../../types';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/Spinner';
import { formatRupiah } from '../../utils/format';

type Tab = 'menus' | 'categories';

export default function MenusAdminPage() {
  const [tab, setTab] = useState<Tab>('menus');
  const [menus, setMenus] = useState<Menu[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');

  // Modal state
  const [menuModal, setMenuModal] = useState(false);
  const [catModal, setCatModal] = useState(false);
  const [editMenu, setEditMenu] = useState<Menu | null>(null);
  const [editCat, setEditCat] = useState<MenuCategory | null>(null);

  const fetchAll = async () => {
    try {
      const [m, c] = await Promise.all([menuApi.getAll(), categoryApi.getAll()]);
      setMenus(m.data.data);
      setCategories(c.data.data);
    } catch { toast.error('Gagal memuat data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── Menu actions ──────────────────────────────
  const handleDeleteMenu = async (menu: Menu) => {
    if (!confirm(`Hapus menu "${menu.name}"?`)) return;
    try {
      await menuApi.delete(menu.id);
      toast.success('Menu dihapus');
      fetchAll();
    } catch { toast.error('Gagal menghapus menu'); }
  };

  const handleToggleAvailable = async (menu: Menu) => {
    const form = new FormData();
    form.append('isAvailable', String(!menu.isAvailable));
    try {
      await menuApi.update(menu.id, form);
      toast.success(`${menu.name} ${!menu.isAvailable ? 'diaktifkan' : 'dinonaktifkan'}`);
      fetchAll();
    } catch { toast.error('Gagal update status'); }
  };

  // ── Category actions ──────────────────────────
  const handleDeleteCat = async (cat: MenuCategory) => {
    if (!confirm(`Hapus kategori "${cat.name}"?\nSemua menu di kategori ini harus dipindahkan dulu.`)) return;
    try {
      await categoryApi.delete(cat.id);
      toast.success('Kategori dihapus');
      fetchAll();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Gagal menghapus');
    }
  };

  // ── Filtered menus ────────────────────────────
  const filtered = menus
    .filter((m) => filterCat === 'all' || m.category?.id === filterCat)
    .filter((m) => !search || m.name.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Manajemen Menu</h1>
          <p className="text-gray-400 text-sm mt-0.5">
            {menus.length} item · {categories.length} kategori
          </p>
        </div>
        <Button onClick={() => { setEditMenu(null); setMenuModal(true); }}>
          <Plus size={16} /> Tambah Menu
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {(['menus', 'categories'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${tab === t ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {t === 'menus' ? `Menu (${menus.length})` : `Kategori (${categories.length})`}
          </button>
        ))}
      </div>

      {/* ── MENUS TAB ────────────────────────────── */}
      {tab === 'menus' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex gap-3 flex-wrap">
            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
              <Search size={15} className="text-gray-400 flex-shrink-0" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama menu…"
                className="text-sm outline-none flex-1 bg-transparent"
              />
            </div>
            <div className="relative">
              <select
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
                className="appearance-none bg-white border border-gray-200 rounded-xl px-4 py-2 pr-8 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-brand-300 cursor-pointer"
              >
                <option value="all">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Menu</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Kategori</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Harga</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Stok</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-400">
                      Tidak ada menu ditemukan
                    </td>
                  </tr>
                ) : (
                  filtered.map((menu) => (
                    <tr key={menu.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {menu.imageUrl ? (
                            <img
                              src={menu.imageUrl}
                              alt={menu.name}
                              className="w-10 h-10 rounded-xl object-cover flex-shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                              <ImageOff size={16} className="text-gray-400" />
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-gray-800">{menu.name}</p>
                            {menu.description && (
                              <p className="text-xs text-gray-400 truncate max-w-xs">{menu.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block px-2.5 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs font-medium">
                          {menu.category?.name ?? '–'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-800">
                        {formatRupiah(Number(menu.price))}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-500">
                        {menu.stockCount == null ? '∞' : menu.stockCount}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleToggleAvailable(menu)}
                          title={menu.isAvailable ? 'Nonaktifkan' : 'Aktifkan'}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold"
                        >
                          {menu.isAvailable ? (
                            <>
                              <ToggleRight size={20} className="text-green-500" />
                              <span className="text-green-600">Aktif</span>
                            </>
                          ) : (
                            <>
                              <ToggleLeft size={20} className="text-gray-400" />
                              <span className="text-gray-400">Nonaktif</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => { setEditMenu(menu); setMenuModal(true); }}
                          >
                            <Pencil size={13} />
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleDeleteMenu(menu)}
                          >
                            <Trash2 size={13} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── CATEGORIES TAB ───────────────────────── */}
      {tab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => { setEditCat(null); setCatModal(true); }}>
              <Plus size={16} /> Tambah Kategori
            </Button>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Deskripsi</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Urutan</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Jumlah Menu</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-gray-800">{cat.name}</td>
                    <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{cat.description ?? '–'}</td>
                    <td className="px-4 py-3 text-center text-gray-500">{cat.displayOrder}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="bg-brand-50 text-brand-600 font-semibold px-2.5 py-0.5 rounded-full text-xs">
                        {cat._count?.menus ?? 0} item
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${cat.isActive ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                        {cat.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="secondary" onClick={() => { setEditCat(cat); setCatModal(true); }}>
                          <Pencil size={13} />
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleDeleteCat(cat)}>
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MODALS ──────────────────────────────── */}
      <Modal
        open={menuModal}
        onClose={() => setMenuModal(false)}
        title={editMenu ? 'Edit Menu' : 'Tambah Menu'}
        size="lg"
      >
        <MenuForm
          initial={editMenu}
          categories={categories}
          onSuccess={() => { setMenuModal(false); fetchAll(); }}
          onClose={() => setMenuModal(false)}
        />
      </Modal>

      <Modal
        open={catModal}
        onClose={() => setCatModal(false)}
        title={editCat ? 'Edit Kategori' : 'Tambah Kategori'}
        size="sm"
      >
        <CategoryForm
          initial={editCat}
          onSuccess={() => { setCatModal(false); fetchAll(); }}
          onClose={() => setCatModal(false)}
        />
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
// MenuForm
// ─────────────────────────────────────────────
function MenuForm({
  initial, categories, onSuccess, onClose,
}: {
  initial: Menu | null;
  categories: MenuCategory[];
  onSuccess: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [price, setPrice] = useState(String(initial?.price ?? ''));
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [isAvailable, setIsAvailable] = useState(initial?.isAvailable ?? true);
  const [stockCount, setStockCount] = useState(initial?.stockCount != null ? String(initial.stockCount) : '');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(initial?.imageUrl ?? null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) { toast.error('Pilih kategori'); return; }

    setLoading(true);
    const form = new FormData();
    form.append('name', name);
    form.append('description', description);
    form.append('price', price);
    form.append('categoryId', categoryId);
    form.append('isAvailable', String(isAvailable));
    if (stockCount) form.append('stockCount', stockCount);
    if (fileRef.current?.files?.[0]) form.append('image', fileRef.current.files[0]);

    try {
      if (initial) {
        await menuApi.update(initial.id, form);
        toast.success('Menu diperbarui');
      } else {
        await menuApi.create(form);
        toast.success('Menu ditambahkan');
      }
      onSuccess();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Gagal menyimpan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      {/* Image upload */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Foto Menu</label>
        <div className="flex items-center gap-4">
          <div
            onClick={() => fileRef.current?.click()}
            className="w-24 h-24 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer hover:border-brand-400 overflow-hidden transition-colors"
          >
            {preview ? (
              <img src={preview} alt="preview" className="w-full h-full object-cover" />
            ) : (
              <ImageOff size={24} className="text-gray-300" />
            )}
          </div>
          <div className="text-xs text-gray-400">
            <p>Klik untuk upload</p>
            <p>JPG, PNG, WEBP — maks 5MB</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Menu *</label>
          <input
            required value={name} onChange={(e) => setName(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
            placeholder="Contoh: Mie Goreng Spesial"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Harga (Rp) *</label>
          <input
            required type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
            placeholder="15000"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Kategori *</label>
          <select
            value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300 bg-white"
          >
            <option value="">Pilih kategori…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Stok (kosongkan = unlimited)</label>
          <input
            type="number" min="0" value={stockCount} onChange={(e) => setStockCount(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
            placeholder="Unlimited"
          />
        </div>

        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-gray-700">Tersedia</label>
          <button
            type="button" onClick={() => setIsAvailable(!isAvailable)}
            className="flex items-center gap-1.5"
          >
            {isAvailable
              ? <ToggleRight size={24} className="text-green-500" />
              : <ToggleLeft size={24} className="text-gray-400" />}
          </button>
        </div>

        <div className="col-span-2">
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Deskripsi</label>
          <textarea
            value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300 resize-none"
            placeholder="Deskripsi singkat menu…"
          />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Batal</Button>
        <Button type="submit" loading={loading} className="flex-1">
          {initial ? 'Simpan Perubahan' : 'Tambah Menu'}
        </Button>
      </div>
    </form>
  );
}

// ─────────────────────────────────────────────
// CategoryForm
// ─────────────────────────────────────────────
function CategoryForm({
  initial, onSuccess, onClose,
}: {
  initial: MenuCategory | null;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [displayOrder, setDisplayOrder] = useState(String(initial?.displayOrder ?? 0));
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const payload = { name, description, displayOrder: Number(displayOrder), isActive };
    try {
      if (initial) {
        await categoryApi.update(initial.id, payload);
        toast.success('Kategori diperbarui');
      } else {
        await categoryApi.create(payload);
        toast.success('Kategori ditambahkan');
      }
      onSuccess();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Gagal menyimpan');
    } finally {
      setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Kategori *</label>
        <input
          required value={name} onChange={(e) => setName(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
          placeholder="Contoh: Minuman"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Deskripsi</label>
        <input
          value={description} onChange={(e) => setDescription(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
          placeholder="Opsional"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Urutan Tampil</label>
        <input
          type="number" min="0" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
        />
      </div>
      <div className="flex items-center gap-3">
        <label className="text-sm font-semibold text-gray-700">Aktif</label>
        <button type="button" onClick={() => setIsActive(!isActive)}>
          {isActive ? <ToggleRight size={24} className="text-green-500" /> : <ToggleLeft size={24} className="text-gray-400" />}
        </button>
      </div>
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Batal</Button>
        <Button type="submit" loading={loading} className="flex-1">
          {initial ? 'Simpan' : 'Tambah'}
        </Button>
      </div>
    </form>
  );
}
