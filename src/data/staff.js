// SAMPLE DATA — fictional staff for the demo. There is no real access control in this frontend.

export const ROLES = [
  { id: 'owner', name: 'Owner / Admin', blurb: 'Full control of the business, settings and staff.' },
  { id: 'manager', name: 'Manager', blurb: 'Runs daily operations, purchasing, reports and expenses.' },
  { id: 'pharmacist', name: 'Pharmacist', blurb: 'Reviews prescriptions and handles orders and counter sales.' },
  { id: 'cashier', name: 'Cashier', blurb: 'Bills customers at the counter. Limited to selling.' },
  { id: 'inventory', name: 'Inventory Staff', blurb: 'Receives stock, manages batches and suppliers.' },
]

// full | view | none
const P = (owner, manager, pharmacist, cashier, inventory) => ({ owner, manager, pharmacist, cashier, inventory })
export const MODULES = [
  ['Dashboard', P('full', 'full', 'view', 'none', 'view')],
  ['Products & categories', P('full', 'full', 'view', 'view', 'full')],
  ['Inventory & batches', P('full', 'full', 'view', 'none', 'full')],
  ['Purchases', P('full', 'full', 'none', 'none', 'full')],
  ['Suppliers', P('full', 'full', 'none', 'none', 'full')],
  ['Point of Sale', P('full', 'full', 'full', 'full', 'none')],
  ['Sales & refunds', P('full', 'full', 'view', 'view', 'none')],
  ['Online orders', P('full', 'full', 'full', 'view', 'view')],
  ['Customers', P('full', 'full', 'view', 'view', 'none')],
  ['Prescriptions', P('full', 'view', 'full', 'none', 'none')],
  ['Expenses & payments', P('full', 'full', 'none', 'none', 'none')],
  ['Reports', P('full', 'full', 'none', 'none', 'view')],
  ['Staff & settings', P('full', 'view', 'none', 'none', 'none')],
]

export const staff = [
  ['Demo Owner', 'owner', '+880 1700-000001', 'owner@nobodhara.example'],
  ['Maliha Rahman', 'manager', '+880 1700-000002', 'manager@nobodhara.example'],
  ['Sample Pharmacist', 'pharmacist', '+880 1700-000003', 'pharmacist@nobodhara.example'],
  ['Rakib Hossain', 'cashier', '+880 1700-000004', 'cashier@nobodhara.example'],
  ['Shuvo Das', 'inventory', '+880 1700-000005', 'stock@nobodhara.example'],
].map(([name, role, phone, email], i) => ({ id: `st${i + 1}`, name, role, phone, email, active: true }))
