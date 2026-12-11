import { useState } from 'react'
import { api } from './api.js'
import { categories, methods, today } from '../../shared/rules.js'
export function Entry({ record, type = 'expense', onSave, onCancel }) {
  const [data, set] = useState(
    record
      ? { ...record, amount: (record.amount / 100).toFixed(2) }
      : {
          type,
          title: '',
          amount: '',
          category: categories[type][0],
          method: 'UPI',
          date: today(),
          note: '',
        },
  )
  const [error, err] = useState(''),
    [busy, working] = useState(false)
  const change = (key, value) =>
    set((v) => ({
      ...v,
      [key]: value,
      ...(key === 'type' ? { category: categories[value][0] } : {}),
    }))
  const field = (name, label, props = {}) => (
    <label>
      {label}
      <input
        name={name}
        value={data[name]}
        onChange={(e) => change(name, e.target.value)}
        required
        {...props}
      />
    </label>
  )
  const select = (key, label, options) => (
    <label>
      {label}
      <select value={data[key]} onChange={(e) => change(key, e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  )
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    working(true)
    try {
      await api[record ? 'put' : 'post']('/transactions' + (record ? '/' + record._id : ''), data)
      onSave()
    } catch (e) {
      err(e.message)
    } finally {
      working(false)
    }
  }
  return (
    <form onSubmit={submit} className="form">
      <div className="seg">
        {['expense', 'income'].map((x) => (
          <button
            type="button"
            key={x}
            className={data.type === x ? 'selected' : ''}
            aria-pressed={data.type === x}
            onClick={() => change('type', x)}
          >
            {x}
          </button>
        ))}
      </div>
      {field('title', 'Title', { maxLength: 100, placeholder: 'e.g. Weekly groceries' })}
      {field('amount', 'Amount (₹)', { inputMode: 'decimal', placeholder: '0.00' })}
      <div className="formgrid">
        {select('category', 'Category', categories[data.type])}
        {select('method', 'Payment method', methods)}
      </div>
      {field('date', 'Date', { type: 'date', max: today() })}
      {field('note', 'Note (optional)', { required: false, maxLength: 500 })}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="primary" disabled={busy}>
          Save transaction
        </button>
      </div>
    </form>
  )
}
