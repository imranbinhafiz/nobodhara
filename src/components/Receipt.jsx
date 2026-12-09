import { formatBDT } from '@/utils/currency'
import { formatDateTime } from '@/utils/date'

/**
 * Printable receipt. The id="receipt" wrapper is the only thing shown when printing
 * (see the @media print rules in index.css).
 */
export default function Receipt({ sale, settings, customer, showBatch = true }) {
  if (!sale) return null
  const footer = settings.invoiceFooter || 'Thank you for choosing us.'
  return (
    <div id="receipt" className="mx-auto w-full max-w-[320px] rounded-md border border-dashed border-border bg-white p-4 font-mono text-[12px] leading-relaxed text-black">
      <div className="text-center">
        {settings.logo && <img src={settings.logo} alt="" className="mx-auto mb-1 h-10 w-10 object-contain" />}
        <p className="text-base font-extrabold tracking-tight">{settings.name}</p>
        <p>{settings.address}</p>
        <p>{settings.phone}</p>
      </div>
      <div className="my-2 border-t border-dashed border-black/40" />
      <div className="flex justify-between"><span>Invoice</span><span className="font-bold">{sale.invoiceNo}</span></div>
      <div className="flex justify-between"><span>Date</span><span>{formatDateTime(sale.createdAt)}</span></div>
      <div className="flex justify-between"><span>Customer</span><span>{customer?.name || 'Walk-in'}</span></div>
      <div className="flex justify-between"><span>Payment</span><span>{sale.payment}{sale.paymentStatus === 'unpaid' ? ' (DUE)' : ''}</span></div>
      <div className="my-2 border-t border-dashed border-black/40" />
      <ul className="space-y-1.5">
        {sale.lines.map((l, i) => (
          <li key={i}>
            <div className="flex justify-between gap-2"><span className="min-w-0 break-words">{l.name}</span><span>{formatBDT(l.qty * l.unitPrice)}</span></div>
            <div className="text-[11px] text-black/60">
              {l.qty} × {formatBDT(l.unitPrice)}
              {showBatch && l.allocations?.length > 0 && <> · Batch {l.allocations.map((a) => `${a.batchNo} (${a.qty})`).join(', ')}</>}
            </div>
          </li>
        ))}
      </ul>
      <div className="my-2 border-t border-dashed border-black/40" />
      <div className="flex justify-between"><span>Subtotal</span><span>{formatBDT(sale.subtotal)}</span></div>
      {sale.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>− {formatBDT(sale.discount)}</span></div>}
      <div className="flex justify-between text-sm font-extrabold"><span>TOTAL</span><span>{formatBDT(sale.total)}</span></div>
      {sale.refunded && <p className="mt-2 text-center font-bold">** REFUNDED **</p>}
      <div className="my-2 border-t border-dashed border-black/40" />
      <p className="text-center">{footer}</p>
      <p className="mt-1 text-center text-[10px] text-black/50">Demo receipt. Not a tax invoice.</p>
    </div>
  )
}
