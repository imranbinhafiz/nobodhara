import { useDemoStore } from '@/store/useDemoStore'

// English text is the key. Anything missing in Bangla falls back to English.
const BN = {
  // admin navigation
  Overview: 'ওভারভিউ', Products: 'পণ্য', Categories: 'ক্যাটাগরি', Inventory: 'ইনভেন্টরি', Purchases: 'ক্রয়',
  Suppliers: 'সরবরাহকারী', Sales: 'বিক্রয়', 'Point of Sale': 'পয়েন্ট অব সেল', Orders: 'অর্ডার', Customers: 'গ্রাহক',
  Prescriptions: 'প্রেসক্রিপশন', Expenses: 'খরচ', Payments: 'পেমেন্ট', Reports: 'রিপোর্ট', 'Staff & Roles': 'কর্মী ও ভূমিকা', Settings: 'সেটিংস',
  Admin: 'অ্যাডমিন', 'Customer View': 'কাস্টমার ভিউ', 'Demo data': 'ডেমো ডেটা', New: 'নতুন',
  // storefront navigation
  Home: 'হোম', Medicines: 'ঔষধ', 'Healthcare Products': 'স্বাস্থ্যপণ্য', 'Personal Care': 'ব্যক্তিগত যত্ন', 'Baby Care': 'শিশুর যত্ন',
  'Health Devices': 'স্বাস্থ্য ডিভাইস', Offers: 'অফার', 'About Us': 'আমাদের সম্পর্কে',
  Shop: 'শপ', Rx: 'প্রেসক্রিপশন', Cart: 'কার্ট', Account: 'অ্যাকাউন্ট',
  Contact: 'যোগাযোগ', Newsletter: 'নিউজলেটার',
}

export const LANGS = [['en', 'English'], ['bn', 'বাংলা (Bangla)']]

/** Returns a translate function for the language chosen in Admin → Settings. */
export function useT() {
  const lang = useDemoStore((s) => s.settings.language)
  return (key) => (lang === 'bn' ? BN[key] || key : key)
}
