// nav = which top-navigation tab the category belongs to
export const categories = [
  { slug: 'prescription-medicines', name: 'Prescription Medicines', nav: 'medicines' },
  { slug: 'otc-medicines', name: 'OTC Medicines', nav: 'medicines' },
  { slug: 'vitamins-supplements', name: 'Vitamins & Supplements', nav: 'healthcare' },
  { slug: 'baby-care', name: 'Baby Care', nav: 'baby' },
  { slug: 'personal-care', name: 'Personal Care', nav: 'personal' },
  { slug: 'skin-care', name: 'Skin Care', nav: 'personal' },
  { slug: 'womens-care', name: "Women's Care", nav: 'personal' },
  { slug: 'mens-care', name: "Men's Care", nav: 'personal' },
  { slug: 'dental-oral-care', name: 'Dental & Oral Care', nav: 'personal' },
  { slug: 'diabetes-care', name: 'Diabetes Care', nav: 'devices' },
  { slug: 'medical-devices', name: 'Medical Devices', nav: 'devices' },
  { slug: 'surgical-products', name: 'Surgical Products', nav: 'healthcare' },
  { slug: 'healthcare-wellness', name: 'Healthcare & Wellness', nav: 'healthcare' },
]

// Top-nav groups → /category/:nav (e.g. /category/medicines, /category/baby-care)
export const navGroups = {
  medicines: 'Medicines',
  healthcare: 'Healthcare Products',
  personal: 'Personal Care',
  baby: 'Baby Care',
  devices: 'Health Devices',
}
