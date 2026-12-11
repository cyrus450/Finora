import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Eye, EyeOff, CalendarDays } from 'lucide-react'
import { Brand, Stats, Terrain, ErrorBox } from './ui'
import { CashFlow, Distribution } from './charts'
import { api } from './api'
import { monthLabel, monthNow, shiftMonth } from '../../shared/rules'
const month = monthNow()
const trend = [53000, 68500, 61200, 77800, 75000, 86500].map((v, i) => {
  const e = [28100, 37200, 29500, 40800, 42500, 38450][i]
  return { month: shiftMonth(month, i - 5), income: v * 100, expenses: e * 100, net: (v - e) * 100 }
})
const sample = {
  month,
  first: trend[0].month,
  trend,
  ...trend.at(-1),
  changes: { income: 15.33, expenses: -9.53, net: 47.85 },
  expenseCategories: [
    ['Rent', 18000],
    ['Groceries', 8460],
    ['Food', 7240],
    ['Transport', 4750],
  ].map(([name, v]) => ({ name, value: v * 100, percent: (v / 38450) * 100 })),
}
export function Landing({ setUser }) {
  const nav = useNavigate(),
    [error, err] = useState(''),
    [busy, setBusy] = useState(false)
  async function demo() {
    if (!import.meta.env.DEV) {
      nav('/login')
      return
    }

    setBusy(true)
    try {
      setUser((await api.post('/auth/demo')).data)
      nav('/app')
    } catch (e) {
      err(e.message)
    } finally {
      setBusy(false)
    }
  }
  const [sampleCat, choose] = useState(null)
  return (
    <div className="landing">
      <header className="public-bar">
        <div className="public-inner">
          <Brand />
          <nav aria-label="Preview sections">
            <a href="#overview" className="current">
              Overview
            </a>
            <a href="#cash-flow">Cash flow</a>
            <a href="#spending">Spending</a>
          </nav>
          <div className="public-actions">
            <Link className="signin" to="/login">
              Sign in <ArrowUpRight size={15} />
            </Link>
            <Link className="primary small" to="/register">
              Get started <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>
      <main className="landing-main">
        <section className="hero" id="overview">
          <Terrain />
          <div className="hero-copy">
            <div className="eyebrow">
              <i />
              Personal finance intelligence
            </div>
            <h1>
              Understand your money.
              <br />
              <em>Shape your future.</em>
            </h1>
            <p>Track your income, spending and savings goals in one private workspace.</p>
            <button className="primary" onClick={demo} disabled={busy}>
              {busy ? 'Opening demo…' : import.meta.env.DEV ? 'Explore demo' : 'Sign in to demo'}
              <ArrowRight size={16} />
            </button>
          </div>
          <div className="hero-caption">
            <i /> Finora workspace preview
          </div>
        </section>
        {error && <ErrorBox message={error} retry={demo} />}
        <section className="overview-wrap">
          <div className="overview-title">
            <div>
              <div className="eyebrow">
                <i />
                Sample statement
              </div>
              <h2>Financial overview</h2>
            </div>
            <span className="month-control">
              <CalendarDays size={15} />
              {monthLabel(month)}
            </span>
          </div>
          <Stats data={sample} />
          <div className="chart-grid">
            <CashFlow data={sample} />
            <Distribution data={sample} onCategory={choose} />
          </div>
          {sampleCat && (
            <div className="sample-detail" role="status">
              {sampleCat} accounts for{' '}
              {sample.expenseCategories.find((x) => x.name === sampleCat)?.percent.toFixed(1)}% of
              sample spending.{' '}
              <button className="textbtn" onClick={demo}>
                Explore the demo ledger <ArrowRight size={13} />
              </button>
            </div>
          )}
        </section>
      </main>
      <footer>
        <Brand />
        <span>Personal Finance Intelligence</span>
        <span className="local">
          <i /> Local-first workspace
        </span>
      </footer>
    </div>
  )
}
export function AuthPage({ register, setUser }) {
  const [visible, show] = useState(false),
    [error, err] = useState(''),
    [busy, setBusy] = useState(false),
    nav = useNavigate()
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    err('')
    try {
      setUser(
        (
          await api.post(
            '/auth/' + (register ? 'register' : 'login'),
            Object.fromEntries(new FormData(e.target)),
          )
        ).data,
      )
      nav('/app')
    } catch (e) {
      err(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="auth-screen">
      <div className="auth-brand">
        <Brand />
      </div>
      <section className="auth-card">
        <div className="art-band">
          <Terrain />
        </div>
        <div className="auth-content">
          <div className="eyebrow">
            <i />
            Finora workspace
          </div>
          <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
          <p>
            {register
              ? 'Start your personal finance statement.'
              : 'Sign in to your personal finance workspace.'}
          </p>
          <form className="form" onSubmit={submit}>
            {register && (
              <label>
                Display name
                <input name="name" required maxLength={60} autoComplete="name" />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <div className="password">
                <input
                  name="password"
                  type={visible ? 'text' : 'password'}
                  minLength={register ? 8 : undefined}
                  required
                  autoComplete={register ? 'new-password' : 'current-password'}
                />
                <button
                  type="button"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  onClick={() => show(!visible)}
                >
                  {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            {error && <ErrorBox message={error} />}
            <button className="primary" disabled={busy}>
              {register ? 'Create account' : 'Sign in'}
              <ArrowRight size={15} />
            </button>
          </form>
          <div className="auth-foot">
            {register ? 'Already have an account?' : 'New to Finora?'}{' '}
            <Link to={register ? '/login' : '/register'}>
              {register ? 'Sign in' : 'Create an account'}
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
