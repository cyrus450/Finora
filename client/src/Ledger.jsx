import React, { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search,
  Download,
  SlidersHorizontal,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
  RotateCcw,
} from 'lucide-react'
import { useResource } from './hooks'
import { money, dayLabel, categories, methods, monthLabel, lastDay } from '../../shared/rules'
import { ChartTitle, Empty, ErrorBox, Heading, pct } from './ui'
import { Distribution } from './charts'
const sorts = {
  'date-desc': 'Newest first',
  'date-asc': 'Oldest first',
  'amount-desc': 'Highest amount',
  'amount-asc': 'Lowest amount',
}
export function Rows({ items, edit, remove, compact = false }) {
  if (!items.length) return <Empty>No transactions to show.</Empty>
  return (
    <div className={'records ' + (compact ? 'compact' : '')}>
      {items.map((t) => (
        <div className={'record ' + (t.amount >= 100000000 ? 'large-record' : '')} key={t._id}>
          <span className={'record-icon ' + (t.type === 'income' ? 'green' : 'pink')}>
            {t.type === 'income' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
          </span>
          <div className="record-title">
            <strong title={t.title}>{t.title}</strong>
            <small>
              {t.category} <b>·</b> {t.method}
            </small>
            {!compact && t.note && <small>{t.note}</small>}
          </div>
          <time>{dayLabel(t.date)}</time>
          <strong className={'record-amount ' + (t.type === 'income' ? 'green' : 'pink')}>
            {t.type === 'income' ? '+' : '−'}
            {money(t.amount)}
          </strong>
          {edit && (
            <div className="row-actions">
              <button className="iconbtn" aria-label={'Edit ' + t.title} onClick={() => edit(t)}>
                <Pencil size={15} />
              </button>
              <button
                className="iconbtn"
                aria-label={'Delete ' + t.title}
                onClick={() => remove(t)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
export function Ledger({ type, month, version, edit, remove, retry }) {
  const [params, setParams] = useSearchParams(),
    [showFilters, toggle] = useState(false)
  const q = new URLSearchParams(params)
  if (type) {
    q.set('type', type)
    q.set('from', month + '-01')
    q.set('to', lastDay(month))
  }
  const apiPath = '/transactions?' + q
  const { data, error } = useResource(apiPath, version)
  const analysis = useResource('/analytics?month=' + month, version)
  const change = (key, val) =>
    setParams(
      (old) => {
        const p = new URLSearchParams(old)
        if (val) p.set(key, val)
        else p.delete(key)
        if (key !== 'page') p.delete('page')
        if (key === 'type') p.delete('category')
        return p
      },
      { replace: true },
    )
  const active = [...q].filter(([key]) => !['sort', 'page', 'limit'].includes(key))
  const focusType = type || q.get('type')
  const options = (key, label, values) => (
    <label>
      {label}
      <select value={q.get(key) || ''} onChange={(e) => change(key, e.target.value)}>
        <option value="">All</option>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  )
  const title = type === 'income' ? 'Income' : type === 'expense' ? 'Expenses' : 'Transactions',
    a = analysis.data
  return (
    <>
      <Heading
        kicker="Transaction ledger"
        title={title}
        subtitle={type ? monthLabel(month) : 'Search and manage your recorded activity.'}
      />
      {type && a && (
        <div className="focus-grid">
          <div className="panel focus-summary">
            <div className="eyebrow">
              <i />
              Monthly {title.toLowerCase()}
            </div>
            <h2>{money(type === 'income' ? a.income : a.expenses)}</h2>
            <p>
              {pct(a.changes[type === 'income' ? 'income' : 'expenses'])} change vs previous month
            </p>
            {type === 'expense' && (
              <>
                <p>
                  Largest category <strong>{a.expenseCategories[0]?.name ?? 'N/A'}</strong>
                </p>
                <p>
                  Daily average <strong>{money(a.dailyAverage)}</strong> over {a.days} calendar days
                </p>
              </>
            )}
          </div>
          <Distribution
            key={type}
            data={a}
            income={type === 'income'}
            onCategory={(name) => change('category', name)}
          />
        </div>
      )}
      {type && analysis.error && <ErrorBox message={analysis.error} retry={retry} />}
      <section className="panel">
        <ChartTitle
          icon={ReceiptText}
          title={type ? 'Recent records' : 'Transaction history'}
          subtitle={data ? data.total + ' matching records' : 'Loading records…'}
        >
          <a className="btn small" href={'/api/transactions/export?' + q} download>
            <Download size={15} />
            Export CSV
          </a>
        </ChartTitle>
        <div className="ledger-tools">
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Search transactions"
              placeholder="Search transactions…"
              value={q.get('search') || ''}
              maxLength={100}
              onChange={(e) => change('search', e.target.value)}
            />
          </label>
          <button onClick={() => toggle(!showFilters)} aria-expanded={showFilters}>
            <SlidersHorizontal size={15} />
            Filters
          </button>
          <select
            aria-label="Sort transactions"
            value={q.get('sort') || 'date-desc'}
            onChange={(e) => change('sort', e.target.value)}
          >
            {Object.entries(sorts).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {showFilters && (
          <div className="filters">
            {!type && (
              <>
                {['from', 'to'].map((k) => (
                  <label key={k}>
                    {k === 'from' ? 'From' : 'Through'}
                    <input
                      type="date"
                      value={q.get(k) || ''}
                      onChange={(e) => change(k, e.target.value)}
                    />
                  </label>
                ))}
                {options('type', 'Type', ['income', 'expense'])}
              </>
            )}
            {options(
              'category',
              'Category',
              focusType ? categories[focusType] : [...new Set(Object.values(categories).flat())],
            )}
            {options('method', 'Payment method', methods)}
          </div>
        )}
        {active.length > 0 && (
          <div className="chips">
            {active.map(([k, v]) => (
              <span key={k}>
                {k} · {v}
              </span>
            ))}
            <button className="textbtn" onClick={() => setParams({})}>
              <RotateCcw size={12} />
              Reset filters
            </button>
          </div>
        )}
        {error ? (
          <ErrorBox message={error} retry={retry} />
        ) : data ? (
          <>
            <Rows items={data.items} edit={edit} remove={remove} />
            <div className="pagination">
              <small>
                Page {data.page} of {Math.max(1, Math.ceil(data.total / data.limit))}
              </small>
              <button
                aria-label="Previous page"
                disabled={data.page <= 1}
                onClick={() => change('page', String(data.page - 1))}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                aria-label="Next page"
                disabled={data.page * data.limit >= data.total}
                onClick={() => change('page', String(data.page + 1))}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <p className="loading">Loading transactions…</p>
        )}
      </section>
    </>
  )
}
