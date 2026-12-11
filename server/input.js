import { categories, methods, parseRupees, today, validDate, validMonth } from '../shared/rules.js'
export function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status })
}
export function string(value, label, max = 100) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max)
    fail(label + ' is required (up to ' + max + ' characters).')
  return value.trim()
}
export function amount(value) {
  try {
    return parseRupees(value)
  } catch (error) {
    fail(error.message)
  }
}
export function date(value) {
  if (!validDate(value)) fail('Choose a valid calendar date.')
  return value
}
export function month(value) {
  if (!validMonth(value)) fail('Choose a valid reporting month.')
  return value
}
export function choice(value, choices, label) {
  if (!choices.includes(value)) fail('Choose a valid ' + label + '.')
  return value
}
export function transaction(body) {
  const type = choice(body.type, Object.keys(categories), 'transaction type')
  const reportingDate = date(body.date)
  if (reportingDate > today()) fail('Transaction dates must be today or earlier.')
  return {
    type,
    date: reportingDate,
    title: string(body.title, 'Title'),
    amount: amount(body.amount),
    category: choice(body.category, categories[type], 'category'),
    method: choice(body.method, methods, 'payment method'),
    note: body.note ? string(body.note, 'Note', 500) : '',
  }
}
