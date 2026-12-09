import { useEffect } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'

import StoreLayout from '@/layouts/StoreLayout'
import AdminLayout from '@/layouts/AdminLayout'

import HomePage from '@/pages/HomePage'
import ProductsPage from '@/pages/ProductsPage'
import ProductDetailPage from '@/pages/ProductDetailPage'
import CartPage from '@/pages/CartPage'
import CheckoutPage from '@/pages/CheckoutPage'
import PrescriptionPage from '@/pages/PrescriptionPage'
import WishlistPage from '@/pages/WishlistPage'
import { LoginPage, RegisterPage } from '@/pages/AuthPages'
import { AccountLayout, AccountHome, OrdersPage, OrderDetailPage, ProfilePage, AddressesPage } from '@/pages/AccountPages'
import { AboutPage, OffersPage, PrivacyPage, TermsPage } from '@/pages/InfoPages'

import Overview from '@/pages/admin/Overview'
import AdminProducts from '@/pages/admin/Products'
import Categories from '@/pages/admin/Categories'
import Inventory from '@/pages/admin/Inventory'
import Purchases from '@/pages/admin/Purchases'
import Suppliers from '@/pages/admin/Suppliers'
import Sales from '@/pages/admin/Sales'
import POS from '@/pages/admin/POS'
import AdminOrders from '@/pages/admin/Orders'
import Customers from '@/pages/admin/Customers'
import AdminPrescriptions from '@/pages/admin/Prescriptions'
import Expenses from '@/pages/admin/Expenses'
import Payments from '@/pages/admin/Payments'
import Reports from '@/pages/admin/Reports'
import Staff from '@/pages/admin/Staff'
import Settings from '@/pages/admin/Settings'

const NotFound = () => (
  <div className="container py-20 text-center">
    <p className="text-lg font-extrabold">We couldn&rsquo;t find that page.</p>
    <p className="mt-1 text-muted-foreground">The link may be old or mistyped.</p>
    <Link to="/" className="mt-3 inline-block font-semibold text-primary">Back to home</Link>
  </div>
)

// Start each page at the top when navigating (HashRouter does not do this itself).
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Customer storefront */}
        <Route element={<StoreLayout />}>
          <Route index element={<HomePage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="category/:slug" element={<ProductsPage />} />
          <Route path="product/:id" element={<ProductDetailPage key="d" />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="prescription" element={<PrescriptionPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="offers" element={<OffersPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="account" element={<AccountLayout />}>
            <Route index element={<AccountHome />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="orders/:id" element={<OrderDetailPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="addresses" element={<AddressesPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Admin dashboard */}
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<Categories />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="purchases" element={<Purchases />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="sales" element={<Sales />} />
          <Route path="pos" element={<POS />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="customers" element={<Customers />} />
          <Route path="prescriptions" element={<AdminPrescriptions />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="payments" element={<Payments />} />
          <Route path="reports" element={<Reports />} />
          <Route path="staff" element={<Staff />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <Toaster position="top-center" offset={64} />
    </>
  )
}
