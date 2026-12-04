/**
 * SettingsPage — App-wide configuration managed by admin.
 *
 * Settings stored in the `settings` DB table (key/value).
 * Current settings:
 *  - tax_enabled   (boolean)  — toggle PPN 11%
 *  - tax_rate      (number)   — tax rate, e.g. 0.11
 *  - restaurant_name
 *  - restaurant_address
 *
 * Saving calls PUT /api/settings with the full settings array.
 */
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Save, Store, Receipt, Percent, ToggleRight, ToggleLeft, Info,
} from 'lucide-react';
import { settingsApi } from '../../services/api';
import type { Setting } from '../../types';
import { Button } from '../../components/ui/Button';
import { PageLoader } from '../../components/ui/Spinner';

export default function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);

  // Local editable state
  const [restaurantName, setRestaurantName]       = useState('');
  const [restaurantAddress, setRestaurantAddress] = useState('');
  const [taxEnabled, setTaxEnabled]               = useState(true);
  const [taxRate, setTaxRate]                     = useState('0.11');

  useEffect(() => {
    settingsApi.getAll()
      .then((res) => {
        const data: Setting[] = res.data.data;
        setSettings(data);

        const get = (key: string) => data.find((s) => s.key === key)?.value ?? '';
        setRestaurantName(get('restaurant_name'));
        setRestaurantAddress(get('restaurant_address'));
        setTaxEnabled(get('tax_enabled') === 'true');
        setTaxRate(get('tax_rate') || '0.11');
      })
      .catch(() => toast.error('Gagal memuat pengaturan'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    // Validate tax rate
    const rate = parseFloat(taxRate);
    if (isNaN(rate) || rate < 0 || rate > 1) {
      toast.error('Tax rate harus antara 0 dan 1 (contoh: 0.11 untuk 11%)');
      return;
    }

    setSaving(true);
    try {
      await settingsApi.update([
        { key: 'restaurant_name',    value: restaurantName,         label: 'Nama Restoran' },
        { key: 'restaurant_address', value: restaurantAddress,      label: 'Alamat Restoran' },
        { key: 'tax_enabled',        value: String(taxEnabled),     label: 'Aktifkan PPN' },
        { key: 'tax_rate',           value: taxRate,                label: 'Tax Rate (0-1)' },
      ]);
      toast.success('Pengaturan tersimpan!');
    } catch { toast.error('Gagal menyimpan pengaturan'); }
    finally { setSaving(false); }
  };

  if (loading) return <PageLoader />;

  const taxPercent = parseFloat(taxRate) * 100;

  return (
    <div className="p-6 max-w-2xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Pengaturan Aplikasi</h1>
        <p className="text-gray-400 text-sm mt-0.5">Konfigurasi nama restoran, pajak, dan lainnya</p>
      </div>

      {/* ── Restaurant info ───────────────────────── */}
      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 px-6 py-4 bg-gray-50 border-b border-gray-100">
          <Store size={18} className="text-brand-500" />
          <h2 className="font-bold text-gray-700">Informasi Restoran</h2>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Nama Restoran
            </label>
            <input
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-300 transition"
              placeholder="Contoh: KopiLuvium"
            />
            <p className="text-xs text-gray-400 mt-1">
              Ditampilkan di header struk pembayaran
            </p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Alamat
            </label>
            <textarea
              rows={2}
              value={restaurantAddress}
              onChange={(e) => setRestaurantAddress(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-300 resize-none transition"
              placeholder="Jl. Contoh No.1, Kota"
            />
          </div>
        </div>
      </section>

      {/* ── Tax settings ──────────────────────────── */}
      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 px-6 py-4 bg-gray-50 border-b border-gray-100">
          <Receipt size={18} className="text-brand-500" />
          <h2 className="font-bold text-gray-700">Pajak & Biaya</h2>
        </div>
        <div className="p-6 space-y-5">
          {/* Tax toggle */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
            <div className="flex items-start gap-3">
              <Percent size={20} className={taxEnabled ? 'text-brand-500' : 'text-gray-400'} />
              <div>
                <p className="font-semibold text-gray-800 text-sm">Aktifkan PPN</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Pajak Pertambahan Nilai dikenakan ke setiap pesanan
                </p>
              </div>
            </div>
            <button
              onClick={() => setTaxEnabled(!taxEnabled)}
              className="flex-shrink-0"
            >
              {taxEnabled
                ? <ToggleRight size={32} className="text-brand-500" />
                : <ToggleLeft  size={32} className="text-gray-300" />}
            </button>
          </div>

          {/* Tax rate input */}
          <div className={`transition-opacity ${taxEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Besaran PPN
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-300 transition pr-24"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-500">
                = {isNaN(taxPercent) ? '–' : `${taxPercent.toFixed(0)}%`}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Masukkan dalam desimal: 0.11 = 11%, 0.10 = 10%
            </p>
          </div>

          {/* Preview */}
          {taxEnabled && (
            <div className="bg-brand-50 border border-brand-100 rounded-2xl p-4 text-sm">
              <div className="flex items-start gap-2">
                <Info size={15} className="text-brand-500 flex-shrink-0 mt-0.5" />
                <div className="text-brand-700 space-y-1">
                  <p className="font-semibold">Contoh perhitungan:</p>
                  <p>Subtotal: Rp 50.000</p>
                  <p>PPN {isNaN(taxPercent) ? '–' : `${taxPercent.toFixed(0)}%`}: Rp {isNaN(taxPercent) ? '–' : (50000 * parseFloat(taxRate)).toLocaleString('id-ID')}</p>
                  <p className="font-bold border-t border-brand-200 pt-1 mt-1">
                    Total: Rp {isNaN(taxPercent) ? '–' : (50000 * (1 + parseFloat(taxRate))).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── All raw settings (read-only overview) ─── */}
      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100">
          <h2 className="font-bold text-gray-700 text-sm">Semua Pengaturan (Referensi)</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {settings.map((s) => (
            <div key={s.key} className="flex items-center justify-between px-6 py-3 text-sm hover:bg-gray-50">
              <div>
                <p className="font-mono text-xs text-gray-400">{s.key}</p>
                <p className="text-gray-600 text-xs mt-0.5">{s.label}</p>
              </div>
              <span className="font-semibold text-gray-700 font-mono text-xs bg-gray-100 px-2.5 py-1 rounded-lg">
                {s.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Save button */}
      <div className="flex justify-end pb-4">
        <Button loading={saving} onClick={handleSave} size="lg">
          <Save size={18} /> Simpan Pengaturan
        </Button>
      </div>
    </div>
  );
}
