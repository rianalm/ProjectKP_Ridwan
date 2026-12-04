/**
 * PrintReceipt — rendered off-screen and triggered via window.print().
 * Thermal-friendly layout: 80mm width, monospace font.
 * When printing, CSS hides everything except #receipt-print.
 */
import type { Order } from '../../types';
import { formatRupiah, formatDate } from '../../utils/format';

interface Props { order: Order }

export function PrintReceipt({ order }: Props) {
  const now = new Date().toLocaleString('id-ID');

  return (
    <div
      style={{
        fontFamily: "'Courier New', Courier, monospace",
        fontSize: '12px',
        width: '80mm',
        padding: '8px',
        color: '#000',
        lineHeight: '1.6',
      }}
    >
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '8px' }}>
        <p style={{ fontSize: '16px', fontWeight: 'bold' }}>KOPILUVIUM</p>
        <p>Pamulang, Tangerang Selatan</p>
        <p>Tel: 08xxx-xxxx-xxxx</p>
        <p>{'─'.repeat(32)}</p>
      </div>

      {/* Order info */}
      <div>
        <p>No: {order.orderNumber}</p>
        <p>Tgl: {formatDate(order.createdAt)}</p>
        <p>Meja: {order.table?.tableNumber ?? 'Take-Away'}</p>
        {order.customerName && <p>Nama: {order.customerName}</p>}
        <p>Kasir: {'Staff'}</p>
        <p>{'─'.repeat(32)}</p>
      </div>

      {/* Items */}
      <div>
        {order.orderItems.map((item) => {
          const name = item.menuName.length > 20
            ? item.menuName.substring(0, 18) + '..'
            : item.menuName;
          const subtotal = formatRupiah(Number(item.subtotal));
          return (
            <div key={item.id} style={{ marginBottom: '4px' }}>
              <p style={{ fontWeight: 'bold' }}>{name}</p>
              <p style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>  {item.quantity} x {formatRupiah(Number(item.menuPrice))}</span>
                <span>{subtotal}</span>
              </p>
              {item.notes && <p style={{ fontSize: '11px', color: '#555' }}>  * {item.notes}</p>}
            </div>
          );
        })}
        <p>{'─'.repeat(32)}</p>
      </div>

      {/* Totals */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Subtotal</span><span>{formatRupiah(Number(order.subtotal))}</span>
        </div>
        {Number(order.taxAmount) > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>PPN 11%</span><span>{formatRupiah(Number(order.taxAmount))}</span>
          </div>
        )}
        <p>{'─'.repeat(32)}</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '14px' }}>
          <span>TOTAL</span><span>{formatRupiah(Number(order.totalAmount))}</span>
        </div>
        {order.payment && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
            <span>Bayar ({order.payment.paymentMethod.toUpperCase()})</span>
            <span>{order.payment.status === 'paid' ? 'LUNAS' : 'BELUM LUNAS'}</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ textAlign: 'center', marginTop: '12px', fontSize: '11px' }}>
        <p>{'─'.repeat(32)}</p>
        <p>Terima kasih atas kunjungan Anda!</p>
        <p>Simpan struk ini sebagai bukti pembayaran</p>
        <p style={{ marginTop: '4px', color: '#999' }}>Dicetak: {now}</p>
      </div>
    </div>
  );
}
