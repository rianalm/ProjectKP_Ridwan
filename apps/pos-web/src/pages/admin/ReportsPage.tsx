/**
 * ReportsPage — Sales analytics dashboard for admin.
 *
 * Sections:
 *  1. Date range filter (preset shortcuts + custom range)
 *  2. Summary KPI cards (revenue, orders, avg order value)
 *  3. Daily revenue line chart (Recharts)
 *  4. Channel breakdown (QR vs POS) — donut + stat cards
 *  5. Top selling menus — bar chart + ranked list
 */
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  TrendingUp, ShoppingBag, Receipt, BarChart2,
  QrCode, Monitor, CalendarDays,
} from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from 'recharts';
import { reportApi } from '../../services/api';
import { PageLoader } from '../../components/ui/Spinner';
import { formatRupiah, formatDateOnly } from '../../utils/format';

// ── Preset date ranges ────────────────────────
const PRESETS = [
  { label: 'Hari ini',   days: 0 },
  { label: '7 hari',     days: 7 },
  { label: '30 hari',    days: 30 },
  { label: '90 hari',    days: 90 },
] as const;

function toDateStr(d: Date) {
  return d.toISOString().slice(0, 10);
}

interface SalesSummary {
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
}

interface DailyData {
  date: string;
  revenue: number;
  orders: number;
}

interface ChannelData {
  qr_self_order: { orders: number; revenue: number };
  pos_manual:    { orders: number; revenue: number };
}

interface TopMenu {
  menuId: string;
  menuName: string;
  totalQuantity: number;
  totalRevenue: number;
}

export default function ReportsPage() {
  const [preset, setPreset]       = useState<number>(30);
  const [startDate, setStartDate] = useState(toDateStr(new Date(Date.now() - 30 * 86400000)));
  const [endDate, setEndDate]     = useState(toDateStr(new Date()));
  const [loading, setLoading]     = useState(true);

  const [summary, setSummary]   = useState<SalesSummary | null>(null);
  const [daily, setDaily]       = useState<DailyData[]>([]);
  const [channel, setChannel]   = useState<ChannelData | null>(null);
  const [topMenus, setTopMenus] = useState<TopMenu[]>([]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const params = { startDate, endDate };
      const [salesRes, channelRes, topRes] = await Promise.all([
        reportApi.sales(params),
        reportApi.byChannel(params),
        reportApi.topMenus({ ...params, limit: '10' }),
      ]);
      setSummary(salesRes.data.data.summary);
      setDaily(salesRes.data.data.daily);
      setChannel(channelRes.data.data);
      setTopMenus(topRes.data.data);
    } catch { toast.error('Gagal memuat laporan'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [startDate, endDate]);

  const applyPreset = (days: number) => {
    setPreset(days);
    const end   = new Date();
    const start = new Date(Date.now() - days * 86400000);
    setEndDate(toDateStr(end));
    setStartDate(toDateStr(days === 0 ? end : start));
  };

  // ── Channel donut data ────────────────────────
  const donutData = channel
    ? [
        { name: 'QR Self-Order', value: channel.qr_self_order.revenue, count: channel.qr_self_order.orders, color: '#f97316' },
        { name: 'POS Manual',    value: channel.pos_manual.revenue,    count: channel.pos_manual.orders,    color: '#3b82f6' },
      ]
    : [];

  const totalChannelRevenue = donutData.reduce((s, d) => s + d.value, 0);

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 space-y-6">
      {/* ── Header ───────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Laporan Penjualan</h1>
        <p className="text-gray-400 text-sm mt-0.5">Analitik performa restoran</p>
      </div>

      {/* ── Date filter ──────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 flex flex-wrap items-center gap-3 shadow-sm">
        <CalendarDays size={18} className="text-gray-400" />
        <div className="flex gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.days}
              onClick={() => applyPreset(p.days)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                preset === p.days && p.days !== -1
                  ? 'bg-brand-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <input
            type="date"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setPreset(-1); }}
            className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-brand-300"
          />
          <span className="text-gray-400 text-xs">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setPreset(-1); }}
            className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-brand-300"
          />
        </div>
      </div>

      {/* ── KPI cards ────────────────────────────── */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {
            label: 'Total Pendapatan',
            value: formatRupiah(summary?.totalRevenue ?? 0),
            icon: <TrendingUp size={22} className="text-brand-500" />,
            bg: 'bg-brand-50',
          },
          {
            label: 'Total Pesanan',
            value: (summary?.totalOrders ?? 0).toString(),
            icon: <ShoppingBag size={22} className="text-blue-500" />,
            bg: 'bg-blue-50',
          },
          {
            label: 'Rata-rata per Order',
            value: formatRupiah(summary?.avgOrderValue ?? 0),
            icon: <Receipt size={22} className="text-green-500" />,
            bg: 'bg-green-50',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className={`w-11 h-11 ${kpi.bg} rounded-xl flex items-center justify-center mb-3`}>
              {kpi.icon}
            </div>
            <p className="text-2xl font-bold text-gray-800">{kpi.value}</p>
            <p className="text-sm text-gray-400 mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* ── Daily revenue chart ───────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <BarChart2 size={18} className="text-brand-500" />
          <h2 className="font-bold text-gray-800">Pendapatan Harian</h2>
        </div>

        {daily.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-gray-300 text-sm">
            Tidak ada data untuk rentang tanggal ini
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={daily} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickFormatter={(v) => new Date(v).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                width={48}
              />
              <Tooltip
                formatter={(value: number) => [formatRupiah(value), 'Pendapatan']}
                labelFormatter={(label) => formatDateOnly(label)}
                contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', fontSize: '13px' }}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#f97316"
                strokeWidth={2.5}
                dot={{ fill: '#f97316', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Channel breakdown ─────────────────────── */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="font-bold text-gray-800 mb-4">Breakdown Channel</h2>

          {totalChannelRevenue === 0 ? (
            <div className="flex items-center justify-center h-36 text-gray-300 text-sm">Tidak ada data</div>
          ) : (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    dataKey="value"
                    paddingAngle={3}
                  >
                    {donutData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => [formatRupiah(v), 'Pendapatan']}
                    contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="flex-1 space-y-3">
                {donutData.map((d) => (
                  <div key={d.name}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: d.color }} />
                      <span className="text-xs text-gray-600 font-medium">{d.name}</span>
                    </div>
                    <p className="text-base font-bold text-gray-800 ml-5">{formatRupiah(d.value)}</p>
                    <p className="text-xs text-gray-400 ml-5">{d.count} pesanan</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Channel stat cards */}
        <div className="space-y-4">
          {[
            { label: 'QR Self-Order', icon: <QrCode size={20} className="text-brand-500" />, bg: 'bg-brand-50', data: channel?.qr_self_order },
            { label: 'POS Manual',    icon: <Monitor size={20} className="text-blue-500" />,  bg: 'bg-blue-50',  data: channel?.pos_manual },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center gap-4">
              <div className={`w-11 h-11 ${c.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                {c.icon}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-700">{c.label}</p>
                <p className="text-lg font-bold text-gray-800">{formatRupiah(c.data?.revenue ?? 0)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">Pesanan</p>
                <p className="text-xl font-bold text-gray-700">{c.data?.orders ?? 0}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Top menus ─────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h2 className="font-bold text-gray-800 mb-5">Menu Terlaris (Top 10)</h2>

        {topMenus.length === 0 ? (
          <div className="text-center py-10 text-gray-300 text-sm">Tidak ada data</div>
        ) : (
          <div className="grid grid-cols-2 gap-6">
            {/* Bar chart */}
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={topMenus.slice(0, 8)}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <YAxis
                  type="category"
                  dataKey="menuName"
                  width={110}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickFormatter={(v: string) => v.length > 16 ? v.slice(0, 14) + '…' : v}
                />
                <Tooltip
                  formatter={(v: number) => [v, 'Terjual']}
                  contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="totalQuantity" radius={[0, 6, 6, 0]}>
                  {topMenus.slice(0, 8).map((_, i) => (
                    <Cell
                      key={i}
                      fill={i === 0 ? '#f97316' : i === 1 ? '#fb923c' : i === 2 ? '#fdba74' : '#e5e7eb'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Ranked list */}
            <div className="space-y-2">
              {topMenus.map((menu, idx) => (
                <div key={menu.menuId} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    idx === 0 ? 'bg-yellow-400 text-white' :
                    idx === 1 ? 'bg-gray-400 text-white' :
                    idx === 2 ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-700 truncate">{menu.menuName}</p>
                    <p className="text-xs text-gray-400">{formatRupiah(menu.totalRevenue)}</p>
                  </div>
                  <span className="text-sm font-bold text-brand-500 flex-shrink-0">
                    {menu.totalQuantity}×
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
