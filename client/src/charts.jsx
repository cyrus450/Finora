import React, { useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import { ChartNoAxesColumnIncreasing, ChartPie, TrendingUp } from 'lucide-react'
import { money, monthLabel } from '../../shared/rules'
import { ChartTitle, Empty, pct } from './ui'
export const palette = [
  '#50dbad',
  '#af9aef',
  '#ffa780',
  '#7ba8ee',
  '#f1c66c',
  '#f18a9d',
  '#79d3d7',
  '#b9c884',
  '#bdabc9',
  '#d8ac91',
  '#8da7b0',
  '#e4c7a5',
]
const short = (m) => monthLabel(m, 'short').split(' ')[0]
function compact(paise) {
  for (const [unit, suffix] of [
    [1e9, 'Cr'],
    [1e7, 'L'],
    [1e5, 'k'],
  ]) {
    if (Math.abs(paise) >= unit) return '₹' + Number((paise / unit).toFixed(1)) + suffix
  }
  return money(paise)
}
const axis = {
  stroke: 'var(--muted)',
  fontSize: 11,
  axisLine: false,
  tickLine: false,
  tickMargin: 10,
}
const tip = {
  contentStyle: {
    background: 'var(--surface2)',
    border: '1px solid var(--border)',
    borderRadius: 9,
    color: 'var(--text)',
    fontSize: 12,
  },
  labelStyle: { color: 'var(--text)' },
  itemStyle: { color: 'var(--text)' },
  cursor: { fill: 'rgba(148,163,184,.09)' },
  formatter: (value) => money(value),
}
function Details({ summary, rows }) {
  return (
    <details className="chart-details">
      <summary>{summary}</summary>
      <ul>
        {rows.map(([key, value]) => (
          <li key={key}>
            <span>{key}</span>
            <strong>{value}</strong>
          </li>
        ))}
      </ul>
    </details>
  )
}
export function CashFlow({ data }) {
  const chart = data.trend.map((t) => ({ ...t, label: short(t.month) }))
  return (
    <section className="panel cash" id="cash-flow">
      <ChartTitle
        icon={ChartNoAxesColumnIncreasing}
        title="Cash flow"
        subtitle={monthLabel(data.first, 'short') + ' – ' + monthLabel(data.month, 'short')}
      />
      <div className="legend">
        <span>
          <i className="dot green" />
          Income
        </span>
        <span>
          <i className="dot pink" />
          Expenses
        </span>
      </div>
      {chart.some((row) => row.income || row.expenses) ? (
        <div className="chart-area" key={data.first + data.month}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chart}
              barGap={5}
              barCategoryGap="24%"
              margin={{ top: 8, left: 0, right: 5, bottom: 6 }}
            >
              <CartesianGrid stroke="var(--grid)" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="label" {...axis} />
              <YAxis {...axis} width={55} tickFormatter={compact} />
              <Tooltip {...tip} />
              <Bar
                isAnimationActive={false}
                name="Income"
                dataKey="income"
                fill="var(--chart-income)"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
              <Bar
                isAnimationActive={false}
                name="Expenses"
                dataKey="expenses"
                fill="var(--chart-expense)"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <Empty>No transactions in this period. Add a transaction or choose another month.</Empty>
      )}
      <Details
        summary="View cash flow figures"
        rows={chart.map((t) => [
          monthLabel(t.month, 'short'),
          money(t.income) + ' in · ' + money(t.expenses) + ' out',
        ])}
      />
    </section>
  )
}
export function Distribution({ data, onCategory, income = false }) {
  const rows = income ? data.incomeCategories : data.expenseCategories,
    total = income ? data.income : data.expenses
  const [expanded, more] = useState(false)
  return (
    <section className="panel distribution" id={income ? 'income-sources' : 'spending'}>
      <ChartTitle
        icon={ChartPie}
        title={income ? 'Income sources' : 'Expense breakdown'}
        subtitle={monthLabel(data.month)}
      />
      {rows.length ? (
        <>
          <div className="donut">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="73%"
                  outerRadius="95%"
                  stroke="var(--surface)"
                  strokeWidth={3}
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={false}
                  onClick={(item) => onCategory?.(item.name, income ? 'income' : 'expense')}
                  style={{ cursor: onCategory ? 'pointer' : 'default' }}
                >
                  {rows.map((r, i) => (
                    <Cell key={r.name} fill={palette[i % palette.length]} />
                  ))}
                </Pie>
                <Tooltip {...tip} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-label">
              <small>{income ? 'Total income' : 'Total spent'}</small>
              <strong>{money(total)}</strong>
            </div>
          </div>
          <div className="categories">
            {(expanded ? rows : rows.slice(0, 4)).map((r, i) => (
              <button
                key={r.name}
                onClick={() => onCategory?.(r.name, income ? 'income' : 'expense')}
                title={'View ' + r.name + ' transactions'}
              >
                <i style={{ background: palette[i % palette.length] }} />
                {r.name}
                <strong>{money(r.value)}</strong>
                <span>{pct(r.percent)}</span>
              </button>
            ))}
          </div>
          {rows.length > 4 && (
            <button className="textbtn" onClick={() => more(!expanded)}>
              {expanded ? 'Show fewer categories' : 'View all ' + rows.length + ' categories'}
            </button>
          )}
        </>
      ) : (
        <Empty>No {income ? 'income' : 'expenses'} recorded this month.</Empty>
      )}
    </section>
  )
}
export function TrendChart({ title, subtitle, rows, lines, bar = false }) {
  const Chart = bar ? BarChart : LineChart,
    Series = bar ? Bar : Line
  return (
    <section className="panel">
      <ChartTitle icon={TrendingUp} title={title} subtitle={subtitle} />
      <div className="legend">
        {lines.map(([key, name, color]) => (
          <span key={key}>
            <i className="dot" style={{ background: color }} />
            {name}
          </span>
        ))}
      </div>
      <div className="chart-area">
        <ResponsiveContainer width="100%" height="100%">
          <Chart data={rows} margin={{ top: 8, right: 8, bottom: 5, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" strokeDasharray="3 5" />
            <XAxis dataKey="label" {...axis} minTickGap={16} />
            <YAxis width={55} {...axis} tickFormatter={compact} />
            <Tooltip {...tip} />
            <ReferenceLine y={0} stroke="var(--border)" />
            {lines.map(([key, name, color]) => (
              <Series
                key={key}
                name={name}
                dataKey={key}
                type="monotone"
                stroke={color}
                fill={color}
                strokeWidth={bar ? 0 : 2.5}
                dot={false}
                maxBarSize={29}
                isAnimationActive={false}
              />
            ))}
          </Chart>
        </ResponsiveContainer>
      </div>
      <Details
        summary={'View ' + title.toLowerCase() + ' figures'}
        rows={rows.map((r) => [
          r.label,
          lines.map(([key, name]) => name + ' ' + money(r[key])).join(' · '),
        ])}
      />
    </section>
  )
}
