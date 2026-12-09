// SAMPLE DATA — fictional businesses and contacts for demonstration only.
export const suppliers = [
  ['Dhaka Medi Distributors', 'Kamal Hossain', '+880 1711-000101', 'Mirpur Road, Dhanmondi, Dhaka'],
  ['Gulshan Pharma Traders', 'Sabina Akter', '+880 1711-000102', 'Gulshan Avenue, Dhaka'],
  ['Mirpur Health Supplies', 'Rafiq Ahmed', '+880 1711-000103', 'Section 10, Mirpur, Dhaka'],
  ['Banglamotor Medical Agency', 'Nasrin Sultana', '+880 1711-000104', 'Banglamotor, Dhaka'],
  ['Chawkbazar Wholesale Pharma', 'Jahid Karim', '+880 1711-000105', 'Chawkbazar, Old Dhaka'],
  ['Motijheel Surgical House', 'Farhana Yeasmin', '+880 1711-000106', 'Motijheel C/A, Dhaka'],
  ['Uttara Care Distributors', 'Shafiq Islam', '+880 1711-000107', 'Sector 7, Uttara, Dhaka'],
  ['Mohakhali Baby & Wellness Supply', 'Tahmina Rahman', '+880 1711-000108', 'Mohakhali DOHS, Dhaka'],
].map(([company, contact, phone, address], i) => ({
  id: `s${i + 1}`, company, contact, phone, address, email: `orders${i + 1}@supplier.example`,
}))
