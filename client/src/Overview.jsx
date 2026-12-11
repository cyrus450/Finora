import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ReceiptText, Target, Wallet, Landmark, ShieldCheck } from 'lucide-react'
import { monthLabel, dayLabel, money } from '../../shared/rules'
import { Stats, Heading, Terrain, pct, ChartTitle, Empty, ErrorBox } from './ui'
import { CashFlow, Distribution, TrendChart } from './charts'
import { Rows } from './Ledger'
import { Progress } from './Planning'
import { useResource } from './hooks'
export function Overview({ data: a, user, onCategory, version }) {
  const goals = useResource('/goals', version)
  const budget = a.budgets.find((b) => b.scope === 'overall')
  return (
    <>
      <Heading
        kicker="Workspace overview"
        title="Financial dashboard"
        subtitle={'Your statement for ' + monthLabel(a.month) + '.'}
      />
      <section
        className={
          'balance-hero ' +
          (Math.abs(a.recordedBalance) >= 100000000 || Math.abs(a.rate) > 999
            ? 'large-balance'
            : '')
        }
      >
        <Terrain />
        <div className="balance-copy">
          <div className="eyebrow">
            <Wallet size={14} />
            Recorded balance
          </div>
          <h2>{money(a.recordedBalance)}</h2>
          <span>Through {dayLabel(a.cutoff)}</span>
        </div>
        <div className="rate">
          <small>Savings rate</small>
          <strong>{pct(a.rate)}</strong>
          <span>
            {a.changes.rate == null
              ? 'N/A'
              : (a.changes.rate >= 0 ? '+' : '') + a.changes.rate.toFixed(1) + ' pp'}{' '}
            vs last month
          </span>
        </div>
      </section>
      <Stats data={a} />
      <div className="chart-grid">
        <CashFlow data={a} />
        <Distribution data={a} onCategory={onCategory} />
      </div>
      <div className="chart-grid">
        <section className="panel">
          <ChartTitle icon={ReceiptText} title="Recent transactions">
            <Link
              className="textbtn"
              to={'/app/transactions?from=' + a.month + '-01&to=' + a.cutoff}
            >
              View ledger <ArrowRight size={13} />
            </Link>
          </ChartTitle>
          <Rows items={a.recent} compact />
        </section>
        <section className="panel">
          <ChartTitle icon={ShieldCheck} title="Monthly budget" />
          {budget ? (
            <>
              <div className="plan-value">
                {pct(budget.utilization)} <small>used</small>
              </div>
              <Progress value={budget.utilization} tone={budget.remaining < 0 ? 'pink' : 'green'} />
              <p>
                {money(budget.spent)} of {money(budget.limit)}
              </p>
              <small>
                {budget.status} · {money(Math.abs(budget.remaining))}{' '}
                {budget.remaining < 0 ? 'over budget' : 'remaining'}
              </small>
            </>
          ) : (
            <p>No overall budget set</p>
          )}
          <Link className="textbtn block-link" to="/app/budgets">
            Manage budgets <ArrowRight size={13} />
          </Link>
        </section>
      </div>
      <section className="panel">
        <ChartTitle icon={Target} title="Savings progress">
          <Link className="textbtn" to="/app/goals">
            View goals <ArrowRight size={13} />
          </Link>
        </ChartTitle>
        {goals.error ? (
          <ErrorBox message={goals.error} />
        ) : goals.data?.length ? (
          <div className="mini-goals">
            {goals.data.map((g) => (
              <div key={g._id}>
                <strong>{g.title}</strong>
                <Progress value={g.progress} tone="purple" />
                <small>
                  {money(g.saved)} · {pct(g.progress)}
                </small>
              </div>
            ))}
          </div>
        ) : (
          <p>{goals.data ? 'Create a savings goal to track an allocation.' : 'Loading goals…'}</p>
        )}
      </section>
    </>
  )
}
export function Analytics({ month, version, onCategory, retry }) {
  const [period, setPeriod] = useState(6),
    { data: a, error } = useResource('/analytics?month=' + month + '&period=' + period, version)
  return (
    <>
      <Heading
        kicker="Visual analytics"
        title="Analytics"
        subtitle={
          a ? monthLabel(a.first) + ' – ' + monthLabel(a.month) : 'Loading reporting period…'
        }
      >
        <label className="period">
          Period{' '}
          <select value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
            {[3, 6, 12].map((n) => (
              <option key={n} value={n}>
                {n} months
              </option>
            ))}
          </select>
        </label>
      </Heading>
      {error ? (
        <ErrorBox message={error} retry={retry} />
      ) : a ? (
        <>
          <div className="insight">
            <span className="icon-tile green">
              <Landmark size={18} />
            </span>
            <p>
              {a.expenseCategories.length ? (
                <>
                  <strong>{a.expenseCategories[0].name}</strong> was your largest spending category
                  in {monthLabel(month)} at <strong>{money(a.expenseCategories[0].value)}</strong>.
                </>
              ) : (
                'Record an expense to see your spending insights.'
              )}
            </p>
          </div>
          <div className="chart-grid">
            <CashFlow data={a} />
            <Distribution data={a} onCategory={onCategory} />
          </div>
          <div className="equal-grid">
            <TrendChart
              title="Monthly net savings"
              subtitle={monthLabel(a.first, 'short') + ' – ' + monthLabel(month, 'short')}
              rows={a.trend.map((t) => ({ ...t, label: monthLabel(t.month, 'short') }))}
              lines={[['net', 'Net savings', '#ac93ed']]}
            />
            <TrendChart
              title="Daily spending"
              subtitle={monthLabel(month) + ' · ' + a.days + ' calendar days'}
              rows={a.daily.map((d) => ({ ...d, label: String(d.day) }))}
              lines={[['value', 'Expenses', '#ee889c']]}
            />
            {a.budgets.length ? (
              <TrendChart
                title="Budget versus actual"
                subtitle={monthLabel(month)}
                rows={a.budgets.map((b) => ({ ...b, label: b.category || 'Overall' }))}
                lines={[
                  ['limit', 'Limit', '#ac93ed'],
                  ['spent', 'Spent', '#ee889c'],
                ]}
                bar
              />
            ) : (
              <section className="panel">
                <h3>Budget versus actual</h3>
                <Empty>Add a budget to compare spending.</Empty>
              </section>
            )}
            <Distribution data={a} income onCategory={onCategory} />
          </div>
        </>
      ) : (
        <p className="loading">Loading charts…</p>
      )}
    </>
  )
}
