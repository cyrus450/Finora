import React, { useState } from 'react'
import { Plus, Pencil, Trash2, Target, ShieldCheck, Flag, Palette } from 'lucide-react'
import { toast } from 'sonner'
import { api } from './api'
import { useResource } from './hooks'
import { Heading, Modal, Empty, ErrorBox, pct } from './ui'
import { categories, dayLabel, money, monthLabel } from '../../shared/rules'
export function Progress({ value, tone = 'green' }) {
  return (
    <div className={'progress ' + tone}>
      <i style={{ width: Math.min(100, Math.max(0, value)) + '%' }} />
    </div>
  )
}
function PlanForm({ kind, item, month, close, saved }) {
  const goal = kind === 'goals',
    contribute = kind === 'contribute'
  const [scope, setScope] = useState(item?.scope || 'overall'),
    [busy, work] = useState(false),
    [error, err] = useState(''),
    [key] = useState(() => crypto.randomUUID())
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    work(true)
    err('')
    const data = Object.fromEntries(new FormData(e.target))
    try {
      if (contribute)
        await api.post('/goals/' + item._id + '/contributions', { amount: data.amount, key })
      else await api[item ? 'put' : 'post']('/' + kind + (item ? '/' + item._id : ''), data)
      saved()
    } catch (e) {
      err(e.message)
    } finally {
      work(false)
    }
  }
  return (
    <form onSubmit={submit} className="form">
      {contribute ? (
        <>
          <p>
            Allocate savings to {item.title}. Contributions update this goal only. Your recorded
            balance and monthly totals stay the same.
          </p>
          <label>
            Contribution (₹)
            <input name="amount" inputMode="decimal" required autoFocus />
          </label>
        </>
      ) : goal ? (
        <>
          <label>
            Goal title
            <input name="title" defaultValue={item?.title} required maxLength={100} />
          </label>
          <label>
            Target amount (₹)
            <input
              name="target"
              inputMode="decimal"
              required
              defaultValue={item && item.target / 100}
            />
          </label>
          <label>
            Target date
            <input name="targetDate" type="date" defaultValue={item?.targetDate} required />
          </label>
        </>
      ) : (
        <>
          <label>
            Month
            <input name="month" type="month" defaultValue={item?.month || month} required />
          </label>
          <label>
            Budget scope
            <select name="scope" value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="overall">Overall</option>
              <option value="category">Category</option>
            </select>
          </label>
          {scope === 'category' && (
            <label>
              Expense category
              <select name="category" defaultValue={item?.category || 'Food'}>
                {categories.expense.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            Monthly limit (₹)
            <input
              name="limit"
              inputMode="decimal"
              defaultValue={item && item.limit / 100}
              required
            />
          </label>
        </>
      )}
      {error && <ErrorBox message={error} />}
      <div className="actions">
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={busy}>
          {contribute ? 'Save contribution' : 'Save ' + (goal ? 'goal' : 'budget')}
        </button>
      </div>
    </form>
  )
}
export function Planning({ kind, month, version, refresh, confirm }) {
  const goal = kind === 'goals',
    noun = goal ? 'goal' : 'budget',
    [modal, open] = useState(null)
  const { data, error } = useResource('/' + kind + (goal ? '' : '?month=' + month), version)
  return (
    <>
      <Heading
        kicker="Financial planning"
        title={goal ? 'Savings goals' : 'Budgets'}
        subtitle={
          goal
            ? 'Track the amounts you set aside for each goal.'
            : monthLabel(month) + ' spending limits.'
        }
      >
        <button className="primary" onClick={() => open({ kind })}>
          <Plus size={16} />
          New {noun}
        </button>
      </Heading>
      {error ? (
        <ErrorBox message={error} retry={refresh} />
      ) : !data ? (
        <p className="loading">Loading…</p>
      ) : (
        <>
          {!goal && !data.some((b) => b.scope === 'overall') && (
            <p className="notice">No overall budget set</p>
          )}
          {data.length === 0 ? (
            <Empty>
              {goal ? 'Create your first savings goal.' : 'Add a budget to track your spending.'}
            </Empty>
          ) : (
            <div className="plan-grid">
              {data.map((item) => {
                const title = goal ? item.title : item.category || 'Overall budget',
                  value = goal ? item.progress : item.utilization,
                  tone = goal
                    ? 'purple'
                    : item.status === 'Exceeded'
                      ? 'pink'
                      : item.status === 'Healthy'
                        ? 'green'
                        : 'amber'
                return (
                  <article className="panel plan-card" key={item._id}>
                    <div className="plan-top">
                      <span className={'icon-tile ' + tone}>
                        {goal ? <Flag size={18} /> : <ShieldCheck size={18} />}
                      </span>
                      <div className="row-actions">
                        <button
                          className="iconbtn"
                          aria-label={'Edit ' + title}
                          onClick={() => open({ kind, item })}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="iconbtn"
                          aria-label={'Delete ' + title}
                          onClick={() => confirm(kind, item, title)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                    <h2>{title}</h2>
                    <small>
                      {goal ? 'Target · ' + dayLabel(item.targetDate) : monthLabel(item.month)}
                    </small>
                    <div className="plan-value">
                      {money(goal ? item.saved : item.spent)}{' '}
                      <small>of {money(goal ? item.target : item.limit)}</small>
                    </div>
                    <Progress value={value} tone={tone} />
                    <div className="plan-meta">
                      <strong>{pct(value)}</strong>
                      <span className={tone}>
                        {goal ? (item.complete ? 'Completed' : 'In progress') : item.status}
                      </span>
                    </div>
                    {goal ? (
                      <>
                        <button onClick={() => open({ kind: 'contribute', item })}>
                          <Plus size={15} />
                          Add contribution
                        </button>
                        {item.contributions.length > 0 && (
                          <details className="chart-details">
                            <summary>Contributions ({item.contributions.length})</summary>
                            <ul>
                              {item.contributions.map((c) => (
                                <li key={c.key}>
                                  {dayLabel(c.date)}
                                  <strong>{money(c.amount)}</strong>
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </>
                    ) : (
                      <small>
                        {money(Math.abs(item.remaining))}{' '}
                        {item.remaining < 0 ? 'over budget' : 'remaining'}
                      </small>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}
      {modal && (
        <Modal
          title={
            modal.kind === 'contribute'
              ? 'Add contribution'
              : (modal.item ? 'Edit ' : 'New ') + noun
          }
          close={() => open(null)}
        >
          <PlanForm
            {...modal}
            month={month}
            close={() => open(null)}
            saved={() => {
              open(null)
              refresh()
              toast.success(
                modal.kind === 'contribute'
                  ? 'Contribution saved'
                  : noun[0].toUpperCase() + noun.slice(1) + ' saved',
              )
            }}
          />
        </Modal>
      )}
    </>
  )
}
export function Settings({ user, setUser, signOut, toggleTheme }) {
  const [error, err] = useState(''),
    [busy, work] = useState(false)
  async function submit(e, path) {
    e.preventDefault()
    work(true)
    err('')
    try {
      const data = Object.fromEntries(new FormData(e.target))
      if (path === 'password') {
        await api.put('/profile/password', data)
        signOut()
        toast.success('Password updated. Sign in again.')
      } else {
        setUser((await api.patch('/profile', data)).data)
        toast.success('Profile updated')
      }
    } catch (e) {
      err(e.message)
    } finally {
      work(false)
    }
  }
  return (
    <>
      <Heading kicker="Workspace" title="Profile & settings" />
      <div className="plan-grid">
        <section className="panel">
          <h2>Profile</h2>
          <form className="form" onSubmit={(e) => submit(e, 'name')}>
            <label>
              Display name
              <input name="name" defaultValue={user.name} maxLength={60} required />
            </label>
            <label>
              Email
              <input value={user.email} readOnly />
            </label>
            <button className="primary" disabled={busy}>
              Save profile
            </button>
          </form>
        </section>
        <section className="panel">
          <h2>Change password</h2>
          <form className="form" onSubmit={(e) => submit(e, 'password')}>
            <label>
              Current password
              <input
                type="password"
                name="currentPassword"
                autoComplete="current-password"
                required
              />
            </label>
            <label>
              New password
              <input
                type="password"
                name="password"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>
            <button disabled={busy}>Update password</button>
          </form>
        </section>
        <section className="panel">
          <h2>Appearance</h2>
          <p>Current theme · {user.theme}</p>
          <button onClick={toggleTheme}>
            <Palette size={16} />
            Switch to {user.theme === 'dark' ? 'light' : 'dark'} mode
          </button>
        </section>
      </div>
      {error && <ErrorBox message={error} />}
    </>
  )
}
