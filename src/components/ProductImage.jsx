import { useState } from 'react'

// Photo first, drawn illustration as fallback.
// Photos live in /public/prdct_img/. Lookup order for a product:
//   1. an image uploaded in Admin → Products (product.image)
//   2. a photo picked for that exact product (BY_BRAND)
//   3. a photo for its form (medicines only), then its category (BY_FORM, BY_CATEGORY)
//   4. the drawn illustration below (also used if a file fails to load)
// Category tiles on the home page use CATEGORY_PHOTOS (cat-*.jpg) via <CategoryImage />.
const G = '#176B50', M = '#E9F5EF'
const s = { stroke: G, strokeWidth: 2 }

const glyphs = {
  strip: (
    <>
      <rect x="28" y="30" width="64" height="60" rx="6" fill="#fff" {...s} />
      {[0, 1].flatMap((r) => [0, 1, 2].map((c) => (
        <ellipse key={`${r}${c}`} cx={42 + c * 18} cy={48 + r * 24} rx="7" ry="9" fill={M} stroke={G} strokeWidth="1.5" />
      )))}
    </>
  ),
  capsule: (
    <g transform="rotate(-35 60 60)">
      <rect x="28" y="46" width="64" height="28" rx="14" fill="#fff" {...s} />
      <path d="M60 46h18a14 14 0 0 1 0 28H60z" fill={G} />
    </g>
  ),
  bottle: (
    <>
      <rect x="46" y="20" width="28" height="12" rx="3" fill={G} />
      <rect x="38" y="32" width="44" height="68" rx="8" fill="#fff" {...s} />
      <rect x="44" y="56" width="32" height="28" rx="3" fill={M} />
    </>
  ),
  tube: (
    <>
      <path d="M44 28h32l-4 62H48z" fill="#fff" {...s} />
      <rect x="50" y="18" width="20" height="11" rx="2" fill={G} />
      <rect x="50" y="52" width="20" height="18" rx="2" fill={M} />
    </>
  ),
  device: (
    <>
      <rect x="34" y="24" width="52" height="72" rx="10" fill="#fff" {...s} />
      <rect x="42" y="34" width="36" height="24" rx="4" fill={M} />
      <circle cx="60" cy="76" r="9" fill={G} />
    </>
  ),
  sachet: (
    <>
      <path d="M38 28h44v64H38z" fill="#fff" {...s} />
      <path d="M38 28l6 5 6-5 6 5 6-5 6 5 6-5 6 5v0" fill="none" {...s} />
      <rect x="46" y="48" width="28" height="22" rx="3" fill={M} />
    </>
  ),
  box: (
    <>
      <rect x="30" y="36" width="60" height="52" rx="6" fill="#fff" {...s} />
      <path d="M30 52h60" {...s} />
      <rect x="50" y="62" width="20" height="14" rx="3" fill={M} />
    </>
  ),
}

const byForm = {
  Tablet: 'strip', Strips: 'strip', Capsule: 'capsule', Powder: 'sachet', Paste: 'tube', Device: 'device',
  Suspension: 'bottle', Liquid: 'bottle', Lotion: 'bottle', Gel: 'bottle', Bottle: 'bottle',
}

/* ---------- photo mapping (files in public/prdct_img) ---------- */
// 'contain' = clean pack shot, 'cover' = styled / group photo that should fill the frame
const img = (file, fit = 'contain') => ({ file, fit })
const P = {
  // pack shots
  comet: img('comet.jpg'), ceevit: img('ceevit.jpg'), zimax: img('zimax.jpg'),
  diapers: img('baby-diapers.jpg'), sanitizer: img('hand-sanitizer.jpg'), lotion: img('moisturising-lotion.jpg'),
  pads: img('sanitary-pads.jpg'), shave: img('shaving-gel.jpg'),
  glucometer: img('glucometer.jpg'), strips: img('glucose-strips.jpg'),
  gloves: img('surgical-gloves.jpg'), hotBag: img('hot-water-bag.jpg'),
  pipette: img('cat-baby.jpg'),
  // styled / group photos
  ellaOla: img('baby-ella-ola.jpg', 'cover'), kyte: img('baby-kyte.jpg', 'cover'),
  skincare: img('skincare.jpg', 'cover'), skinPack: img('skincare-packaging.jpg', 'cover'),
  oral: img('oral-care.jpg', 'cover'), surgical: img('surgical-supplies.jpg', 'cover'),
  supp: img('supplements.jpg', 'cover'), blister: img('blister-packs.jpg', 'cover'), pills: img('pills-bottles.jpg', 'cover'),
  rx: img('cat-prescription.jpg', 'cover'), devices: img('cat-devices.jpg', 'cover'),
  personal: img('cat-personal.jpg', 'cover'), mens: img('cat-mens.jpg', 'cover'),
  wellness: img('cat-wellness.jpg', 'cover'), womens: img('cat-womens.jpg', 'cover'),
}

// exact product → photo (key = photoSlug(brand)); null = keep the drawn illustration on purpose
const BY_BRAND = {
  zimax: P.zimax, ceevit: P.ceevit, comet: P.comet,
  'calbo-d': P.supp, 'multivit-daily': P.supp, 'omega-3-capsules': P.supp, 'vitamin-d3': P.supp,
  'baby-diapers-m': P.diapers, 'baby-lotion': P.kyte, 'baby-wipes': P.pipette, 'feeding-bottle': P.ellaOla,
  'hand-sanitizer': P.sanitizer, 'face-mask-3-ply': P.surgical,
  'moisturising-lotion': P.lotion, 'sunscreen-spf-50': P.skinPack,
  'sanitary-pads': P.pads, 'shaving-gel': P.shave, toothpaste: P.oral, mouthwash: P.oral,
  'glucometer-kit': P.glucometer, 'glucose-test-strips': P.strips,
  'digital-thermometer': P.devices, 'bp-monitor-arm': P.devices, 'pulse-oximeter': P.devices,
  'surgical-gloves': P.gloves, 'adhesive-bandage': P.surgical,
  'hot-water-bag': P.hotBag, 'digital-weighing-scale': null,
}

// medicines: strips for tablets, capsule blisters for capsules, bottles for liquids / powders
const BY_FORM = { Tablet: P.blister, Capsule: P.rx, Suspension: P.pills, Powder: P.pills }
const MEDICINE_CATS = ['otc-medicines', 'prescription-medicines']

// fallback for any product without its own photo (e.g. items added in Admin)
const BY_CATEGORY = {
  'prescription-medicines': P.blister, 'otc-medicines': P.blister, 'vitamins-supplements': P.supp,
  'baby-care': P.ellaOla, 'personal-care': P.personal, 'skin-care': P.skincare, 'womens-care': P.womens,
  'mens-care': P.mens, 'dental-oral-care': P.oral, 'diabetes-care': P.strips,
  'medical-devices': P.devices, 'surgical-products': P.surgical, 'healthcare-wellness': P.wellness,
}

// "Shop by category" tiles on the home page: styled photos, one per category
const CATEGORY_PHOTOS = {
  'prescription-medicines': P.rx, 'otc-medicines': P.pills, 'vitamins-supplements': P.supp,
  'baby-care': P.pipette, 'personal-care': P.personal, 'skin-care': P.skincare, 'womens-care': P.womens,
  'mens-care': P.mens, 'dental-oral-care': P.oral, 'diabetes-care': P.strips,
  'medical-devices': P.devices, 'surgical-products': P.surgical, 'healthcare-wellness': P.wellness,
}

export const photoSlug = (brand = '') => brand.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const url = (hit) => `${import.meta.env.BASE_URL}prdct_img/${hit.file}`

/** Photo for a product: { src, fit } or null. */
export function photoFor(p) {
  if (p.image) return { src: p.image, fit: 'contain' }
  if (!p.brand || p.brand === 'Preview') return null
  const slug = photoSlug(p.brand)
  let hit = slug in BY_BRAND ? BY_BRAND[slug] : undefined
  if (hit === undefined && MEDICINE_CATS.includes(p.category)) hit = BY_FORM[p.form]
  if (hit === undefined) hit = BY_CATEGORY[p.category]
  return hit ? { src: url(hit), fit: hit.fit } : null
}

/** Styled photo for a category tile (cover-fit, fills the frame). */
export function CategoryImage({ slug, name, className = '' }) {
  const [failed, setFailed] = useState(false)
  const hit = CATEGORY_PHOTOS[slug]
  return (
    <div className={`overflow-hidden bg-[#F2F6F3] ${className}`}>
      {hit && !failed && (
        <img src={url(hit)} alt={name} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      )}
    </div>
  )
}

export default function ProductImage({ product, className = '' }) {
  const [failed, setFailed] = useState(false)
  const photo = failed ? null : photoFor(product)
  return (
    <div className={`aspect-square w-full overflow-hidden bg-[#F2F6F3] ${className}`}>
      {photo ? (
        <img
          src={photo.src} alt={`${product.brand} product`} loading="lazy" onError={() => setFailed(true)}
          className={`h-full w-full ${photo.fit === 'cover' ? 'object-cover' : 'object-contain mix-blend-multiply'}`}
        />
      ) : (
        <svg viewBox="0 0 120 120" className="h-full w-full" role="img" aria-label={`${product.brand} illustration`}>
          {glyphs[byForm[product.form] || 'box']}
        </svg>
      )}
    </div>
  )
}
