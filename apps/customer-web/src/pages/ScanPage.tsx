/**
 * ScanPage — Landing page shown when customer navigates to the root URL.
 * Themed for KopiLuvium Pamulang.
 */
import { QrCode, Coffee } from 'lucide-react';

export default function ScanPage() {
  return (
    <div className="min-h-screen header-gradient flex flex-col items-center justify-center p-6 text-white">
      <div className="text-center max-w-sm w-full">

        {/* Logo area */}
        <div className="w-24 h-24 bg-white/10 border border-white/20 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-xl">
          <Coffee size={44} className="text-gold-300" />
        </div>

        {/* Brand name */}
        <h1 className="text-4xl font-extrabold tracking-tight mb-1">KopiLuvium</h1>
        <p className="text-white/60 text-sm font-semibold tracking-widest uppercase mb-1">Pamulang</p>

        {/* Gold divider */}
        <div className="flex items-center justify-center gap-2 my-5">
          <div className="h-px w-12 bg-gold-400/60" />
          <div className="w-1.5 h-1.5 rounded-full bg-gold-400" />
          <div className="h-px w-12 bg-gold-400/60" />
        </div>

        {/* QR instruction card */}
        <div className="bg-white/10 border border-white/15 backdrop-blur rounded-3xl p-8 mb-6 shadow-xl">
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <QrCode size={36} className="text-gold-300" />
          </div>
          <h2 className="text-xl font-bold mb-2">Scan QR di Mejamu</h2>
          <p className="text-white/60 text-sm leading-relaxed">
            Scan kode QR yang ada di meja kamu untuk mulai memesan. Setiap meja punya kode unik tersendiri.
          </p>
        </div>

        <p className="text-white/40 text-xs">
          Atau tanya ke kasir untuk bantuan pemesanan
        </p>
      </div>
    </div>
  );
}
