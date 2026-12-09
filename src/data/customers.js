// SAMPLE DATA — fictional customers. c001 is the labelled demo account used by the storefront.
const rows = [
  ['Demo Customer', 'Dhanmondi', 'House 12, Road 5'],
  ['Tanvir Ahmed', 'Mirpur', 'Block C, Road 3, Section 10'],
  ['Nusrat Jahan', 'Uttara', 'House 8, Sector 4'],
  ['Mahmudul Hasan', 'Gulshan', 'Road 45, Gulshan 2'],
  ['Sharmin Akter', 'Mohammadpur', 'Tajmahal Road, Block B'],
  ['Arif Rahman', 'Banani', 'Road 11, Block D'],
  ['Farzana Yasmin', 'Badda', 'Merul Badda, Lane 2'],
  ['Imtiaz Karim', 'Bashundhara', 'Block F, Road 6'],
  ['Rubina Khatun', 'Malibagh', 'DIT Road, Flat 3B'],
  ['Shakil Mahmud', 'Rampura', 'Banasree Project, Block E'],
  ['Tasnim Sultana', 'Khilgaon', 'Taltola, Road 7'],
  ['Habibur Rahman', 'Motijheel', 'Fakirapool, Lane 1'],
  ['Mim Chowdhury', 'Lalmatia', 'Block D, Road 2'],
  ['Zahidul Islam', 'Tejgaon', 'Nakhalpara, House 20'],
  ['Sadia Afrin', 'Mirpur', 'Pallabi, Block A'],
]
export const customers = rows.map(([name, area, address], i) => ({
  id: `c${String(i + 1).padStart(3, '0')}`,
  name, area, address, city: 'Dhaka',
  phone: `+880 1${3 + (i % 6)}00-${String(200100 + i * 37).slice(0, 6)}`,
  email: i === 0 ? 'demo@nobodhara.example' : '',
}))
