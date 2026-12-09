import { useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, ArrowRight } from 'lucide-react'
import ProductImage from '@/components/ProductImage'
import { useDemoStore } from '@/store/useDemoStore'
import { unitPrice } from '@/utils/calculations'
import { formatBDT } from '@/utils/currency'
import { cn } from '@/lib/utils'

/** Storefront search with live medicine suggestions (keyboard accessible). */
export default function SearchSuggest({ className }) {
  const navigate = useNavigate()
  const products = useDemoStore((s) => s.products)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const inputRef = useRef(null)
  const listId = useId()
  const term = q.trim().toLowerCase()

  const results = useMemo(() => {
    if (term.length < 1) return []
    const score = (p) => {
      const brand = p.brand.toLowerCase()
      const generic = p.generic.toLowerCase()
      if (brand.startsWith(term)) return 0
      if (generic.startsWith(term)) return 1
      if (brand.includes(term)) return 2
      if (generic.includes(term)) return 3
      if (`${p.manufacturer} ${p.strength}`.toLowerCase().includes(term)) return 4
      return 9
    }
    return products
      .filter((p) => p.active)
      .map((p) => ({ p, s: score(p) }))
      .filter((x) => x.s < 9)
      .sort((a, b) => a.s - b.s || b.p.popularity - a.p.popularity)
      .slice(0, 6)
      .map((x) => x.p)
  }, [products, term])

  const showList = open && term.length >= 1
  const total = results.length + 1 // last row = "see all results"

  const close = () => { setOpen(false); setActive(-1) }
  const goSearch = () => { close(); inputRef.current?.blur(); navigate(`/products?q=${encodeURIComponent(q.trim())}`) }
  const goProduct = (p) => { close(); setQ(''); inputRef.current?.blur(); navigate(`/product/${p.id}`) }

  const submit = (e) => {
    e.preventDefault()
    if (active >= 0 && active < results.length) goProduct(results[active])
    else goSearch()
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % total) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? total - 1 : a - 1)) }
    else if (e.key === 'Escape') close()
  }

  return (
    <form onSubmit={submit} role="search" className={cn('relative', className)}>
      <div className="flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 focus-within:border-primary">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef} value={q} autoComplete="off" enterKeyHint="search"
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1) }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(close, 120)} onKeyDown={onKeyDown}
          role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-label="Search medicines" placeholder="Search medicines, brands, generics…"
          className="h-full w-full bg-transparent outline-none"
        />
      </div>

      {showList && (
        <ul id={listId} role="listbox" aria-label="Suggestions" className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[70vh] overflow-auto rounded-lg border border-border bg-card p-1 shadow-lift">
          {results.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground" role="presentation">No medicines match “{q.trim()}”. Try the generic name or a shorter spelling.</li>}
          {results.map((p, i) => (
            <li key={p.id} id={`${listId}-${i}`} role="option" aria-selected={active === i}>
              <button
                type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => goProduct(p)} onMouseEnter={() => setActive(i)} tabIndex={-1}
                className={cn('flex w-full items-center gap-3 rounded-md p-2 text-left', active === i && 'bg-mint')}
              >
                <span className="h-11 w-11 shrink-0 overflow-hidden rounded-md border border-border"><ProductImage product={p} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{p.brand} <span className="font-semibold text-muted-foreground">{p.strength}</span></span>
                  <span className="block truncate text-xs text-muted-foreground">{p.generic} · {p.manufacturer}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-extrabold text-primary-dark">{formatBDT(unitPrice(p))}</span>
                  {p.rx && <span className="text-[11px] font-bold text-[#8a5a10]">Rx</span>}
                </span>
              </button>
            </li>
          ))}
          <li id={`${listId}-${results.length}`} role="option" aria-selected={active === results.length}>
            <button
              type="button" onMouseDown={(e) => e.preventDefault()} onClick={goSearch} onMouseEnter={() => setActive(results.length)} tabIndex={-1}
              className={cn('flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-bold text-primary', active === results.length && 'bg-mint')}
            >
              See all results for “{q.trim()}”<ArrowRight className="h-4 w-4" />
            </button>
          </li>
        </ul>
      )}
    </form>
  )
}
