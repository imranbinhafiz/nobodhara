import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Tags } from 'lucide-react'
import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { Card, DataTable, EmptyState, PageHeader } from '@/components/PageBits'
import SearchBox, { Stat } from '@/components/SearchBox'
import StatusBadge from '@/components/StatusBadge'
import { useDemoStore } from '@/store/useDemoStore'
import { categories, navGroups } from '@/data/categories'
import { availableQty, productStockStatus } from '@/utils/inventory'
import { categorySales } from '@/utils/analytics'
import { formatBDT, formatNumber } from '@/utils/currency'

export default function Categories() {
  const { products, batches, sales } = useDemoStore()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)

  const rows = useMemo(() => {
    const rev = Object.fromEntries(categorySales(sales, products, categories).map((c) => [c.slug, c.value]))
    return categories
      .filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()))
      .map((c) => {
        const items = products.filter((p) => p.category === c.slug)
        const units = items.reduce((t, p) => t + availableQty(batches, p.id), 0)
        const low = items.filter((p) => p.active && productStockStatus(batches, p) !== 'in-stock').length
        return { id: c.slug, ...c, items, units, low, revenue: rev[c.slug] || 0 }
      })
  }, [products, batches, sales, q])

  const detail = open && rows.find((r) => r.id === open)

  return (
    <div className="space-y-4">
      <PageHeader title="Categories" subtitle="The storefront shop-by-category groups. Revenue comes from recorded sales." actions={<Button asChild variant="outline"><Link to="/admin/products">Manage products</Link></Button>} />
      <div className="grid grid-cols-3 gap-2.5">
        <Stat label="Categories" value={categories.length} />
        <Stat label="Storefront menu groups" value={Object.keys(navGroups).length} />
        <Stat label="Products" value={products.length} />
      </div>
      <SearchBox value={q} onChange={setQ} placeholder="Search categories…" label="Search categories" className="sm:max-w-sm" />
      <Card>
        <DataTable rows={rows} onRowClick={(r) => setOpen(r.id)} empty={<EmptyState icon={Tags} title="No categories match" />} columns={[
          { key: 'n', label: 'Category', render: (r) => <span className="font-bold">{r.name}</span> },
          { key: 'g', label: 'Menu group', render: (r) => <span className="text-muted-foreground">{navGroups[r.nav]}</span> },
          { key: 'p', label: 'Products', align: 'right', render: (r) => r.items.length },
          { key: 'u', label: 'Units in stock', align: 'right', render: (r) => formatNumber(r.units) },
          { key: 'l', label: 'Needs attention', render: (r) => (r.low ? <StatusBadge status="low" label={`${r.low} low / out`} /> : <StatusBadge status="in-stock" label="Healthy" />) },
          { key: 'v', label: 'Sales', align: 'right', render: (r) => <span className="font-semibold">{formatBDT(r.revenue)}</span> },
        ]} />
      </Card>

      <Modal open={!!detail} onOpenChange={(o) => !o && setOpen(null)} variant="drawer" title={detail?.name || ''} description={detail ? `${detail.items.length} products · ${formatBDT(detail.revenue)} in sales` : ''}>
        {detail && (
          detail.items.length === 0 ? <p className="text-sm text-muted-foreground">No products in this category yet.</p> : (
            <ul className="divide-y divide-border rounded-lg border border-border text-sm">
              {detail.items.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="min-w-0"><span className="block truncate font-semibold">{p.brand} {p.strength}</span><span className="block truncate text-xs text-muted-foreground">{p.generic} · {formatBDT(p.price)}</span></span>
                  <span className="flex shrink-0 items-center gap-2"><span className="font-bold">{availableQty(batches, p.id)}</span><StatusBadge status={p.active ? productStockStatus(batches, p) : 'inactive'} /></span>
                </li>
              ))}
            </ul>
          )
        )}
      </Modal>
    </div>
  )
}
