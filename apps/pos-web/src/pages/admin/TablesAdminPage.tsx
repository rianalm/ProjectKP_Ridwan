/**
 * TablesAdminPage — Manage restaurant tables and QR code sessions.
 *
 * Features:
 *  - Table list with status indicators
 *  - Create / Edit / Delete tables
 *  - Generate (or rotate) QR session per table — shows QR image + download button
 *  - Close active session (resets table to available)
 */
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Plus, Pencil, Trash2, QrCode, RefreshCw,
  Download, XCircle, Users, CheckCircle2,
  Clock, AlertCircle,
} from 'lucide-react';
import { tableApi } from '../../services/api';
import type { Table, QrSession } from '../../types';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/Spinner';

// Polyfill roundRect untuk browser lama
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(
    x: number, y: number, w: number, h: number, r: number
  ) {
    this.beginPath();
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r);
    this.lineTo(x + w, y + h - r);
    this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r);
    this.lineTo(x, y + r);
    this.quadraticCurveTo(x, y, x + r, y);
    this.closePath();
    return this;
  };
}

const STATUS_CONFIG = {
  available: { label: 'Tersedia', color: 'bg-green-50 text-green-700 border-green-200', icon: <CheckCircle2 size={13} className="text-green-500" /> },
  occupied:  { label: 'Terisi',   color: 'bg-red-50 text-red-700 border-red-200',   icon: <AlertCircle size={13} className="text-red-500" /> },
  reserved:  { label: 'Reservasi', color: 'bg-yellow-50 text-yellow-700 border-yellow-200', icon: <Clock size={13} className="text-yellow-500" /> },
};

export default function TablesAdminPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);

  const [tableModal, setTableModal] = useState(false);
  const [editTable, setEditTable] = useState<Table | null>(null);

  const [qrModal, setQrModal]     = useState(false);
  const [qrTable, setQrTable]     = useState<Table | null>(null);
  const [qrData, setQrData]       = useState<{ session: QrSession; qrUrl: string } | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [generatingAll, setGeneratingAll] = useState(false);

  const fetchTables = async () => {
    try {
      const res = await tableApi.getAll();
      setTables(res.data.data);
    } catch { toast.error('Gagal memuat data meja'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTables(); }, []);

  // ── Generate semua QR sekaligus ───────────────
  const handleGenerateAll = async () => {
    setGeneratingAll(true);
    try {
      const res = await tableApi.generateAllQr();
      const results = res.data.data as { tableNumber: string; status: string }[];
      const generated = results.filter((r) => r.status === 'generated').length;
      const skipped   = results.filter((r) => r.status === 'skipped').length;
      toast.success(`${generated} QR berhasil dibuat${skipped > 0 ? `, ${skipped} sudah aktif` : ''}`);
      fetchTables();
    } catch { toast.error('Gagal generate QR'); }
    finally { setGeneratingAll(false); }
  };

  // ── Delete table ──────────────────────────────
  const handleDelete = async (table: Table) => {
    if (!confirm(`Hapus meja "${table.tableNumber}"? Semua data QR terkait akan terhapus.`)) return;
    try {
      await tableApi.delete(table.id);
      toast.success(`Meja ${table.tableNumber} dihapus`);
      fetchTables();
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Gagal menghapus meja',
      );
    }
  };

  // ── Open QR modal: generate or show existing ──
  const handleOpenQr = async (table: Table) => {
    setQrTable(table);
    setQrModal(true);

    // Ambil sesi aktif dari data yang sudah ada di table object
    const activeSession = table.qrSessions?.[0];

    if (activeSession && activeSession.qrCodeUrl) {
      // Rekonstruksi qrUrl dari sessionToken
      // Pakai origin yang sama dengan customer app (ganti port 5174 → 5173)
      const customerOrigin = window.location.origin.replace(':5174', ':5173');
      setQrData({
        session: activeSession,
        qrUrl: `${customerOrigin}/menu?token=${activeSession.sessionToken}`,
      });
    } else {
      // Belum ada QR — tampil tombol generate
      setQrData(null);
    }
  };

  // ── Generate / rotate QR ──────────────────────
  const handleGenerateQr = async () => {
    if (!qrTable) return;
    setQrLoading(true);
    try {
      const res = await tableApi.generateQr(qrTable.id);
      setQrData(res.data.data);
      toast.success(`QR baru untuk Meja ${qrTable.tableNumber} dibuat`);
      fetchTables();
    } catch { toast.error('Gagal generate QR'); }
    finally { setQrLoading(false); }
  };

  // ── Close session ─────────────────────────────
  const handleCloseSession = async () => {
    if (!qrData?.session) return;
    if (!confirm('Tutup sesi ini? Meja akan direset ke "Tersedia".')) return;
    try {
      await fetch(`/api/qr-sessions/${qrData.session.sessionToken}/close`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('pos_token')}` },
      });
      toast.success('Sesi ditutup, meja tersedia kembali');
      setQrModal(false);
      setQrData(null);
      fetchTables();
    } catch { toast.error('Gagal menutup sesi'); }
  };

  // ── Download QR dengan template frame menarik ─
  const handleDownloadQr = async () => {
    if (!qrData?.session.qrCodeUrl || !qrTable) return;

    const tableNumber = qrTable.tableNumber;
    const restaurantName = 'KopiLuvium';

    // Canvas size: 600×750 px
    const W = 600;
    const H = 750;

    const canvas = document.createElement('canvas');
    canvas.width  = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    // ── Background gradient navy ──────────────
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0,   '#1e3a5f'); // navy primary
    bgGrad.addColorStop(0.5, '#102440'); // navy mid
    bgGrad.addColorStop(1,   '#050f1e'); // navy dark
    ctx.fillStyle = bgGrad;
    ctx.roundRect(0, 0, W, H, 32);
    ctx.fill();

    // ── Dekorasi lingkaran background ──────────
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-40,  -40,  160, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W+40, -40,  130, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W+60, H+60, 200, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-20,  H+20, 150, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    // ── Header: nama restoran ───────────────────
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(restaurantName, W / 2, 70);

    // ── Sub header: tagline ─────────────────────
    ctx.font = '18px Inter, Arial, sans-serif';
    ctx.globalAlpha = 0.85;
    ctx.fillText('Scan & Pesan Langsung dari Mejamu', W / 2, 105);
    ctx.globalAlpha = 1;

    // ── Divider ─────────────────────────────────
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(60, 125); ctx.lineTo(W - 60, 125);
    ctx.stroke();

    // ── White card untuk QR ─────────────────────
    const cardX = 60;
    const cardY = 145;
    const cardW = W - 120;
    const cardH = 380;
    const cardR = 24;

    // Card shadow
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur  = 30;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#ffffff';
    ctx.roundRect(cardX, cardY, cardW, cardH, cardR);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur  = 0;
    ctx.shadowOffsetY = 0;

    // ── QR code image ke dalam card ─────────────
    await new Promise<void>((resolve) => {
      const qrImg = new Image();
      qrImg.onload = () => {
        const qrSize   = 260;
        const qrX      = cardX + (cardW - qrSize) / 2;
        const qrY      = cardY + 30;
        // Clip rounded QR
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8, 12);
        ctx.clip();
        ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
        ctx.restore();

        // ── Label nomor meja ─────────────────────
        const badgeY = qrY + qrSize + 28;

        // Badge background navy→gold
        const badgeW  = 180;
        const badgeH  = 44;
        const badgeX  = cardX + (cardW - badgeW) / 2;
        const badgeGrad = ctx.createLinearGradient(badgeX, 0, badgeX + badgeW, 0);
        badgeGrad.addColorStop(0, '#fbbf24');
        badgeGrad.addColorStop(1, '#f59e0b');
        ctx.fillStyle = badgeGrad;
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 22);
        ctx.fill();

        ctx.fillStyle   = '#ffffff';
        ctx.font        = 'bold 22px Inter, Arial, sans-serif';
        ctx.textAlign   = 'center';
        ctx.fillText(`Meja ${tableNumber}`, cardX + cardW / 2, badgeY + 29);

        // ── Instruksi singkat ────────────────────
        ctx.fillStyle   = '#9ca3af';
        ctx.font        = '14px Inter, Arial, sans-serif';
        ctx.fillText('Arahkan kamera HP ke QR di atas', cardX + cardW / 2, badgeY + badgeH + 24);

        resolve();
      };
      qrImg.src = qrData.session.qrCodeUrl!;
    });

    // ── Footer area ─────────────────────────────
    const footerY = cardY + cardH + 30;

    // Icon wifi / scan
    ctx.fillStyle   = 'rgba(255,255,255,0.9)';
    ctx.font        = '52px serif';
    ctx.textAlign   = 'center';
    ctx.fillText('📱', W / 2, footerY + 52);

    ctx.fillStyle   = '#ffffff';
    ctx.font        = 'bold 20px Inter, Arial, sans-serif';
    ctx.fillText('Cara Memesan', W / 2, footerY + 90);

    const steps = ['Scan QR Code ini', 'Pilih menu favoritmu', 'Bayar & tunggu pesanan'];
    ctx.font    = '15px Inter, Arial, sans-serif';
    ctx.globalAlpha = 0.85;
    steps.forEach((step, i) => {
      ctx.fillText(`${i + 1}. ${step}`, W / 2, footerY + 118 + i * 24);
    });
    ctx.globalAlpha = 1;

    // ── Bottom border ────────────────────────────
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(60, H - 40); ctx.lineTo(W - 60, H - 40);
    ctx.stroke();

    ctx.fillStyle   = 'rgba(255,255,255,0.5)';
    ctx.font        = '13px Inter, Arial, sans-serif';
    ctx.fillText('Powered by KopiLuvium Digital Ordering', W / 2, H - 18);

    // ── Download ─────────────────────────────────
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const a = document.createElement('a');
    a.href     = dataUrl;
    a.download = `QR-Meja-${tableNumber}.png`;
    a.click();

    toast.success(`QR Meja ${tableNumber} berhasil didownload!`);
  };

  // ── Stats ─────────────────────────────────────
  const stats = {
    total:     tables.length,
    available: tables.filter((t) => t.status === 'available').length,
    occupied:  tables.filter((t) => t.status === 'occupied').length,
    reserved:  tables.filter((t) => t.status === 'reserved').length,
  };

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Manajemen Meja</h1>
          <p className="text-gray-400 text-sm mt-0.5">Kelola meja & QR code pemesanan</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handleGenerateAll} loading={generatingAll}>
            <QrCode size={16} /> Generate Semua QR
          </Button>
          <Button onClick={() => { setEditTable(null); setTableModal(true); }}>
            <Plus size={16} /> Tambah Meja
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Meja',  value: stats.total,    color: 'text-gray-800', bg: 'bg-white' },
          { label: 'Tersedia',    value: stats.available, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Terisi',      value: stats.occupied,  color: 'text-red-600',   bg: 'bg-red-50' },
          { label: 'Reservasi',   value: stats.reserved,  color: 'text-yellow-600', bg: 'bg-yellow-50' },
        ].map((s) => (
          <div key={s.label} className={`${s.bg} rounded-2xl border border-gray-100 p-4`}>
            <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Table grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {tables.map((table) => {
          const cfg = STATUS_CONFIG[table.status];
          // QR aktif = ada session di array (backend sudah filter isActive: true)
          const hasActiveQr = (table.qrSessions?.length ?? 0) > 0 && !!table.qrSessions?.[0]?.qrCodeUrl;

          return (
            <div
              key={table.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col gap-3 hover:shadow-md transition-shadow"
            >
              {/* Table number */}
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-2xl font-bold text-gray-800">{table.tableNumber}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Users size={12} className="text-gray-400" />
                    <span className="text-xs text-gray-400">{table.capacity} kursi</span>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${cfg.color}`}>
                  {cfg.icon} {cfg.label}
                </span>
              </div>

              {/* QR indicator */}
              <div className={`flex items-center gap-1.5 text-xs rounded-lg px-2.5 py-1.5 ${hasActiveQr ? 'bg-brand-50 text-brand-600' : 'bg-gray-100 text-gray-400'}`}>
                <QrCode size={13} />
                {hasActiveQr ? 'QR Aktif' : 'Belum ada QR'}
              </div>

              {/* Actions */}
              <div className="flex gap-1.5">
                <button
                  onClick={() => handleOpenQr(table)}
                  className="flex-1 flex items-center justify-center gap-1 bg-brand-50 hover:bg-brand-100 text-brand-600 rounded-xl py-2 text-xs font-semibold transition-colors"
                  title="Kelola QR"
                >
                  <QrCode size={13} /> QR
                </button>
                <button
                  onClick={() => { setEditTable(table); setTableModal(true); }}
                  className="flex items-center justify-center w-9 h-9 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl transition-colors"
                >
                  <Pencil size={13} />
                </button>
                <button
                  onClick={() => handleDelete(table)}
                  className="flex items-center justify-center w-9 h-9 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {tables.length === 0 && (
        <div className="text-center py-20 text-gray-400">
          <QrCode size={48} className="mx-auto mb-4 opacity-30" />
          <p>Belum ada meja. Tambahkan meja pertama.</p>
        </div>
      )}

      {/* ── MODALS ──────────────────────────────── */}

      {/* Table form */}
      <Modal
        open={tableModal}
        onClose={() => setTableModal(false)}
        title={editTable ? `Edit Meja ${editTable.tableNumber}` : 'Tambah Meja'}
        size="sm"
      >
        <TableForm
          initial={editTable}
          onSuccess={() => { setTableModal(false); fetchTables(); }}
          onClose={() => setTableModal(false)}
        />
      </Modal>

      {/* QR modal */}
      <Modal
        open={qrModal}
        onClose={() => { setQrModal(false); setQrData(null); }}
        title={`QR Code — Meja ${qrTable?.tableNumber}`}
        size="sm"
      >
        <div className="p-6 space-y-4">
          {qrData?.session.qrCodeUrl ? (
            <>
              {/* Preview template frame */}
              <QrFramePreview
                qrDataUrl={qrData.session.qrCodeUrl}
                tableNumber={qrTable?.tableNumber ?? ''}
              />

              <p className="text-xs text-gray-400 text-center break-all px-2">
                {qrData.qrUrl}
              </p>

              <div className="text-xs text-gray-500 bg-blue-50 rounded-xl px-4 py-2.5">
                <span className="font-semibold text-blue-700">Berlaku hingga: </span>
                {new Date(qrData.session.expiresAt).toLocaleString('id-ID')}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button onClick={handleDownloadQr}>
                  <Download size={15} /> Download PNG
                </Button>
                <Button variant="danger" onClick={handleCloseSession}>
                  <XCircle size={15} /> Tutup Sesi
                </Button>
              </div>

              <Button fullWidth variant="secondary" loading={qrLoading} onClick={handleGenerateQr}>
                <RefreshCw size={15} /> Rotate QR Baru
              </Button>
            </>
          ) : (
            <div className="text-center py-6 space-y-4">
              <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto">
                <QrCode size={36} className="text-gray-300" />
              </div>
              <p className="text-gray-500 text-sm">
                Belum ada QR aktif untuk meja ini.
              </p>
              <Button fullWidth loading={qrLoading} onClick={handleGenerateQr}>
                <QrCode size={15} /> Generate QR
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
// QrFramePreview — Preview template frame di modal
// ─────────────────────────────────────────────
function QrFramePreview({ qrDataUrl, tableNumber }: { qrDataUrl: string; tableNumber: string }) {
  return (
    <div className="flex justify-center">
      {/* Mini preview template — skala kecil, mirip hasil download */}
      <div
        className="relative rounded-3xl overflow-hidden flex flex-col items-center"
        style={{
          width: 240,
          background: 'linear-gradient(160deg, #1e3a5f 0%, #102440 50%, #050f1e 100%)',
          padding: '20px 16px 16px',
        }}
      >
        {/* Dekorasi lingkaran */}
        <div className="absolute -top-8 -left-8 w-24 h-24 bg-white/5 rounded-full" />
        <div className="absolute -top-6 -right-6 w-16 h-16 bg-white/5 rounded-full" />
        <div className="absolute -bottom-10 -right-10 w-28 h-28 bg-white/5 rounded-full" />

        {/* Nama restoran */}
        <p className="text-white font-extrabold text-base z-10 mb-0.5">KopiLuvium</p>
        <p className="text-white/50 text-[10px] z-10 mb-3">Scan & Pesan dari Mejamu</p>

        {/* White card */}
        <div className="bg-white rounded-2xl p-3 z-10 w-full flex flex-col items-center shadow-lg">
          <img
            src={qrDataUrl}
            alt="QR Preview"
            className="w-36 h-36 object-contain rounded-lg"
          />
          {/* Badge nomor meja — gold */}
          <div
            className="mt-3 px-5 py-1.5 rounded-full text-white font-bold text-sm"
            style={{ background: 'linear-gradient(90deg, #fbbf24, #f59e0b)' }}
          >
            <span className="text-gray-900">Meja {tableNumber}</span>
          </div>
          <p className="text-gray-400 text-[9px] mt-2 text-center">
            Arahkan kamera HP ke QR di atas
          </p>
        </div>

        {/* Footer steps */}
        <div className="mt-3 z-10 text-center">
          <p className="text-white text-[10px] font-semibold mb-1">Cara Memesan</p>
          {['Scan QR', 'Pilih Menu', 'Bayar & Nikmati'].map((s, i) => (
            <p key={i} className="text-white/75 text-[9px]">{i + 1}. {s}</p>
          ))}
        </div>

        <p className="text-white/30 text-[8px] mt-3 z-10">Powered by KopiLuvium</p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// TableForm
// ─────────────────────────────────────────────
function TableForm({
  initial, onSuccess, onClose,
}: {
  initial: Table | null;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const [tableNumber, setTableNumber] = useState(initial?.tableNumber ?? '');
  const [capacity, setCapacity]       = useState(String(initial?.capacity ?? 4));
  const [status, setStatus]           = useState(initial?.status ?? 'available');
  const [loading, setLoading]         = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const payload = { tableNumber, capacity: Number(capacity), status };
    try {
      if (initial) {
        await tableApi.update(initial.id, payload);
        toast.success('Meja diperbarui');
      } else {
        await tableApi.create(payload);
        toast.success('Meja ditambahkan');
      }
      onSuccess();
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Gagal menyimpan',
      );
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          Nomor / Kode Meja *
        </label>
        <input
          required
          value={tableNumber}
          onChange={(e) => setTableNumber(e.target.value)}
          placeholder="Contoh: A1, B3, VIP-1"
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          Kapasitas (kursi) *
        </label>
        <input
          required
          type="number"
          min="1"
          max="20"
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
        />
      </div>

      {initial && (
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Table['status'])}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300 bg-white"
          >
            <option value="available">Tersedia</option>
            <option value="occupied">Terisi</option>
            <option value="reserved">Reservasi</option>
          </select>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
          Batal
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          {initial ? 'Simpan' : 'Tambah Meja'}
        </Button>
      </div>
    </form>
  );
}
