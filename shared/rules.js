export const categories = {
  income: ['Salary', 'Freelancing', 'Investments', 'Other'],
  expense: [
    'Food',
    'Rent',
    'Transport',
    'Shopping',
    'Education',
    'Healthcare',
    'Groceries',
    'Utilities',
    'Travel',
    'Entertainment',
    'Subscriptions',
    'Other',
  ],
}
export const methods = ['UPI', 'Cash', 'Card', 'Bank transfer']
export const money = (paise, decimals = Number(paise) % 100 !== 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(paise / 100)
export function parseRupees(value) {
  const text = String(value ?? '').trim()
  if (!/^(?:\d+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(text))
    throw new Error('Enter a positive rupee amount with up to two decimal places.')
  const [whole, fraction = ''] = text.replaceAll(',', '').split('.')
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 99999999999)
    throw new Error('Amount must be between ₹0.01 and ₹99,99,99,999.99.')
  return amount
}
export const today = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
export const monthNow = () => today().slice(0, 7)
export const validMonth = (value) =>
  typeof value === 'string' &&
  /^\d{4}-(0[1-9]|1[0-2])$/.test(value) &&
  value >= '1900-01' &&
  value < '9999'
export const validDate = (value) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  validMonth(value.slice(0, 7)) &&
  new Date(value + 'T12:00:00Z').toJSON()?.slice(0, 10) === value
export function shiftMonth(month, offset) {
  const date = new Date(month + '-01T12:00:00Z')
  date.setUTCMonth(date.getUTCMonth() + offset)
  return date.toISOString().slice(0, 7)
}
export const lastDay = (month) =>
  new Date(Date.parse(shiftMonth(month, 1) + '-01T12:00:00Z') - 86400000).toISOString().slice(0, 10)
export const monthLabel = (month, style = 'long') =>
  new Date(month + '-01T12:00:00Z').toLocaleDateString('en-IN', {
    month: style,
    year: 'numeric',
    timeZone: 'UTC',
  })
export const dayLabel = (date) =>
  new Date(date + 'T12:00:00Z').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
