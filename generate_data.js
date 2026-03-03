/**
 * generate_data.js
 * 
 * Run: node generate_data.js
 * 
 * Generates 5000 realistic e-commerce orders and writes:
 *   - bulk_data.ndjson   (ES bulk format, feed directly via curl)
 *   - sample_100.json    (first 100 for inspection)
 */

import { writeFileSync } from 'fs'

const PRODUCTS = [
  { name: 'Wireless Headphones Pro', category: 'Electronics', basePrice: 149 },
  { name: 'Gaming Mechanical Keyboard', category: 'Electronics', basePrice: 89 },
  { name: 'USB-C Hub 7-Port', category: 'Electronics', basePrice: 39 },
  { name: 'Noise Cancelling Earbuds', category: 'Electronics', basePrice: 119 },
  { name: '4K Webcam', category: 'Electronics', basePrice: 79 },
  { name: 'Running Shoes Elite', category: 'Footwear', basePrice: 120 },
  { name: 'Trail Boots Waterproof', category: 'Footwear', basePrice: 145 },
  { name: 'Casual Sneakers Classic', category: 'Footwear', basePrice: 65 },
  { name: 'Yoga Mat Premium', category: 'Sports', basePrice: 45 },
  { name: 'Resistance Bands Set', category: 'Sports', basePrice: 25 },
  { name: 'Protein Powder Vanilla', category: 'Nutrition', basePrice: 55 },
  { name: 'Vitamin D3 Supplement', category: 'Nutrition', basePrice: 18 },
  { name: 'Ergonomic Office Chair', category: 'Furniture', basePrice: 320 },
  { name: 'Standing Desk Converter', category: 'Furniture', basePrice: 180 },
  { name: 'LED Desk Lamp', category: 'Furniture', basePrice: 42 },
  { name: 'Organic Green Tea', category: 'Food & Beverage', basePrice: 22 },
  { name: 'Cold Brew Coffee Kit', category: 'Food & Beverage', basePrice: 35 },
  { name: 'Stainless Steel Water Bottle', category: 'Lifestyle', basePrice: 28 },
  { name: 'Bamboo Cutting Board Set', category: 'Lifestyle', basePrice: 38 },
  { name: 'Smart Watch Series 5', category: 'Electronics', basePrice: 299 },
]

const STATUSES = ['completed', 'completed', 'completed', 'pending', 'processing', 'cancelled', 'refunded']
const PAYMENT_METHODS = ['credit_card', 'credit_card', 'paypal', 'debit_card', 'apple_pay', 'google_pay', 'bank_transfer']
const CITIES = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'Austin']
const FIRST_NAMES = ['Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Oliver', 'Isabella', 'Elijah', 'Sophia', 'James', 'Charlotte', 'Aiden', 'Mia', 'Lucas', 'Amelia', 'Mason', 'Harper', 'Ethan', 'Evelyn', 'Logan']
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Martinez', 'Wilson', 'Anderson', 'Taylor', 'Thomas', 'Hernandez', 'Moore', 'Martin', 'Jackson', 'Thompson', 'White', 'Lopez']
const COUPONS = ['SAVE10', 'SUMMER20', 'WELCOME15', 'VIP25', null, null, null, null, null, null]

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min }
function choice(arr) { return arr[Math.floor(Math.random() * arr.length)] }
function randFloat(min, max, decimals = 2) { return parseFloat((Math.random() * (max - min) + min).toFixed(decimals)) }

function generateOrder(i, date) {
  const product = choice(PRODUCTS)
  const itemCount = rand(1, 5)
  const unitPrice = product.basePrice * randFloat(0.85, 1.25)
  const subtotal = unitPrice * itemCount
  const discount = Math.random() > 0.7 ? subtotal * randFloat(0.05, 0.25) : 0
  const shipping = rand(0, 1) === 0 ? 0 : randFloat(4.99, 14.99)
  const totalAmount = parseFloat((subtotal - discount + shipping).toFixed(2))
  const coupon = choice(COUPONS)
  const customerId = `CUST-${String(rand(1, 2000)).padStart(5, '0')}`
  const firstName = choice(FIRST_NAMES)
  const lastName = choice(LAST_NAMES)

  const doc = {
    order_id: 100000 + i,
    customer_id: customerId,
    customer_name: `${firstName} ${lastName}`,
    product_name: product.name,
    category: product.category,
    unit_price: parseFloat(unitPrice.toFixed(2)),
    item_count: itemCount,
    subtotal: parseFloat(subtotal.toFixed(2)),
    discount: parseFloat(discount.toFixed(2)),
    shipping_cost: parseFloat(shipping.toFixed(2)),
    total_amount: totalAmount,
    status: choice(STATUSES),
    payment_method: choice(PAYMENT_METHODS),
    city: choice(CITIES),
    rating: rand(1, 5),
    order_date: date.toISOString().split('T')[0],
  }

  if (coupon) doc.coupon_code = coupon

  return doc
}

// Generate 5000 orders spread over last 365 days
const orders = []
const now = new Date()
for (let i = 0; i < 5000; i++) {
  const daysAgo = rand(0, 365)
  const date = new Date(now.getTime() - daysAgo * 86400000)
  orders.push(generateOrder(i, date))
}

// Write NDJSON bulk file for ES
let ndjson = ''
orders.forEach(doc => {
  ndjson += JSON.stringify({ index: { _index: 'ecommerce_orders', _id: String(doc.order_id) } }) + '\n'
  ndjson += JSON.stringify(doc) + '\n'
})

writeFileSync('bulk_data.ndjson', ndjson)
console.log(`✓ bulk_data.ndjson written (${orders.length} orders, ${(Buffer.byteLength(ndjson) / 1024).toFixed(1)} KB)`)

// Write sample
writeFileSync('sample_100.json', JSON.stringify(orders.slice(0, 100), null, 2))
console.log('✓ sample_100.json written (first 100 records)')

console.log('\nNext steps:')
console.log('  curl -s -H "Content-Type: application/x-ndjson" -XPOST "http://localhost:9200/_bulk" --data-binary @bulk_data.ndjson | jq .errors')