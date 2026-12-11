import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom'
import { Toaster, toast } from 'sonner'
import {
  LayoutDashboard,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Target,
  Wallet,
  Settings2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Plus,
  Moon,
  Sun,
  ChevronRight,
} from 'lucide-react'
import './style.css'
import { api } from './api'
import { Entry } from './Entry'
import { Landing, AuthPage } from './Public'
import { Brand, Month, Modal, ErrorBox, iconProps } from './ui'
import { useResource } from './hooks'
import { Overview, Analytics } from './Overview'
import { Ledger } from './Ledger'
import { Planning, Settings } from './Planning'
import { monthNow, lastDay } from '../../shared/rules'
const groups = [
  [
    'Overview',
    [
      ['', 'Dashboard', LayoutDashboard],
      ['analytics', 'Analytics', ChartNoAxesCombined],
    ],
  ],
  [
    'Finance',
    [
      ['transactions', 'Transactions', ArrowLeftRight],
      ['income', 'Income', ArrowDownLeft],
      ['expenses', 'Expenses', ArrowUpRight],
      ['budgets', 'Budgets', Wallet],
      ['goals', 'Savings goals', Target],
    ],
  ],
  ['Workspace', [['settings', 'Profile & settings', Settings2]]],
]
function Workspace({ user, setUser }) {
  const nav = useNavigate(),
    loc = useLocation(),
    [month, setMonth] = useState(monthNow),
    [version, bump] = useState(0),
    [form, open] = useState(null),
    [del, deleting] = useState(null),
    [busy, working] = useState(false),
    [mobile, menu] = useState(false),
    [collapsed, collapse] = useState(() => localStorage.getItem('finora-collapse') === 'yes')
  const refresh = () => bump((v) => v + 1),
    { data, error } = useResource('/analytics?month=' + month, version)
  const section = loc.pathname.split('/')[2] || '',
    title = groups.flatMap((g) => g[1]).find((i) => i[0] === section)?.[1] || 'Dashboard'
  useEffect(() => {
    menu(false)
    window.scrollTo(0, 0)
  }, [loc.pathname])
  const logout = async () => {
    try {
      await api.post('/auth/logout')
      setUser(null)
      nav('/login')
    } catch (e) {
      toast.error(e.message)
    }
  }
  const toggleTheme = async () => {
    try {
      setUser(
        (await api.patch('/profile', { theme: user.theme === 'dark' ? 'light' : 'dark' })).data,
      )
    } catch (e) {
      toast.error(e.message)
    }
  }
  const edit = (record) => open({ record })
  const confirm = (kind, item, title) => deleting({ kind, item, title })
  const remove = (t) => confirm('transactions', t, t.title)
  const onCategory = (category, type = 'expense') =>
    nav(
      '/app/transactions?' +
        new URLSearchParams({ type, category, from: month + '-01', to: lastDay(month) }),
    )
  const common = { month, version, refresh, retry: refresh, edit, remove, onCategory, confirm }
  function sideLinks() {
    return (
      <>
        <div className="side-brand">
          <Brand to="/app" />
          <button
            className="iconbtn mobile-close"
            aria-label="Close navigation"
            onClick={() => menu(false)}
          >
            <X size={17} />
          </button>
        </div>
        <nav>
          {groups.map(([group, items]) => (
            <div className="navgroup" key={group}>
              <small>{group}</small>
              {items.map(([path, label, Icon]) => (
                <NavLink
                  end
                  key={path}
                  title={label}
                  aria-label={label}
                  to={'/app' + (path ? '/' + path : '')}
                >
                  <Icon {...iconProps} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-bottom">
          <span className="local">
            <i />
            Local workspace
          </span>
          <Link to="/app/settings" className="identity">
            <span className="avatar">
              {user.name
                .split(' ')
                .slice(0, 2)
                .map((x) => x[0])
                .join('')
                .toUpperCase()}
            </span>
            <div>
              <strong>{user.name}</strong>
              <small>{user.demo ? 'Demo account' : 'Personal account'}</small>
            </div>
          </Link>
          <button className="logout" onClick={logout} title="Sign out">
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </>
    )
  }
  return (
    <div className={'workspace ' + (collapsed ? 'collapsed' : '')}>
      <aside className="rail">{sideLinks()}</aside>
      {mobile && (
        <Modal title="Navigation" close={() => menu(false)}>
          <div className="mobile-nav">{sideLinks()}</div>
        </Modal>
      )}
      <div className="work-main">
        <header className="toolbar">
          <button
            className="iconbtn mobile-open"
            aria-label="Open navigation"
            onClick={() => menu(true)}
          >
            <Menu size={20} />
          </button>
          <button
            className="iconbtn collapse-btn"
            aria-label="Toggle sidebar"
            onClick={() => {
              localStorage.setItem('finora-collapse', collapsed ? 'no' : 'yes')
              collapse(!collapsed)
            }}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          <div className="crumb">
            Workspace <ChevronRight size={13} />
            <strong>{title}</strong>
          </div>
          <div className="toolbar-right">
            {!['transactions', 'goals', 'settings'].includes(section) && (
              <Month value={month} onChange={setMonth} />
            )}
            <button className="iconbtn themebtn" onClick={toggleTheme} aria-label="Switch theme">
              {user.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="primary small"
              onClick={() => open({ type: section === 'income' ? 'income' : 'expense' })}
            >
              <Plus size={17} />
              <span>Add transaction</span>
            </button>
          </div>
        </header>
        <main className="work-content">
          <Routes>
            <Route
              index
              element={
                error ? (
                  <ErrorBox message={error} retry={refresh} />
                ) : data ? (
                  <Overview data={data} user={user} {...common} />
                ) : (
                  <p className="loading">Loading your statement…</p>
                )
              }
            />
            {[
              ['transactions', null],
              ['income', 'income'],
              ['expenses', 'expense'],
            ].map(([path, type]) => (
              <Route
                key={path}
                path={path}
                element={<Ledger key={path} type={type} {...common} />}
              />
            ))}
            <Route path="analytics" element={<Analytics {...common} />} />
            {['goals', 'budgets'].map((k) => (
              <Route key={k} path={k} element={<Planning key={k} kind={k} {...common} />} />
            ))}
            <Route
              path="settings"
              element={
                <Settings
                  user={user}
                  setUser={setUser}
                  signOut={() => {
                    setUser(null)
                    nav('/login')
                  }}
                  toggleTheme={toggleTheme}
                />
              }
            />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </main>
      </div>
      {form && (
        <Modal
          title={form.record ? 'Edit transaction' : 'Add transaction'}
          close={() => open(null)}
        >
          <Entry
            {...form}
            onCancel={() => open(null)}
            onSave={() => {
              open(null)
              refresh()
              toast.success('Transaction saved')
            }}
          />
        </Modal>
      )}
      {del && (
        <Modal
          title={
            'Delete ' +
            (del.kind === 'transactions'
              ? 'transaction'
              : del.kind === 'goals'
                ? 'goal'
                : 'budget') +
            '?'
          }
          close={() => deleting(null)}
        >
          <p>
            Delete “{del.title}”{del.kind === 'goals' ? ' and all its contributions' : ''}? This
            action is permanent.
          </p>
          <div className="actions">
            <button onClick={() => deleting(null)}>Cancel</button>
            <button
              className="danger"
              disabled={busy}
              onClick={async () => {
                working(true)
                try {
                  await api.delete('/' + del.kind + '/' + del.item._id)
                  deleting(null)
                  refresh()
                  toast.success('Record deleted')
                } catch (e) {
                  toast.error(e.message)
                } finally {
                  working(false)
                }
              }}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
function App() {
  const [user, setUser] = useState(null),
    [ready, setReady] = useState(false),
    [offline, setOffline] = useState(!navigator.onLine),
    [bootError, bootFail] = useState(''),
    nav = useNavigate()
  const theme = user?.theme || localStorage.getItem('finora-theme') || 'dark'
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('finora-theme', theme)
  }, [theme])
  const load = () => {
    bootFail('')
    api
      .get('/profile')
      .then((r) => setUser(r.data))
      .catch((e) => {
        if (e.status !== 401) bootFail(e.message)
      })
      .finally(() => setReady(true))
  }
  useEffect(() => {
    load()
    const expired = () => {
        setUser(null)
        nav('/login')
        toast.error('Your session expired. Sign in again.')
      },
      connection = () => setOffline(!navigator.onLine)
    window.addEventListener('session-expired', expired)
    window.addEventListener('offline', connection)
    window.addEventListener('online', connection)
    return () => {
      window.removeEventListener('session-expired', expired)
      window.removeEventListener('offline', connection)
      window.removeEventListener('online', connection)
    }
  }, [])
  return (
    <>
      {offline && (
        <div className="connection" role="status">
          Offline · Updates require a connection to your local server.
        </div>
      )}
      {bootError && <ErrorBox message={bootError} retry={load} />}
      <Routes>
        <Route
          path="/"
          element={user ? <Navigate to="/app" replace /> : <Landing setUser={setUser} />}
        />
        {['login', 'register'].map((path) => (
          <Route
            key={path}
            path={path}
            element={
              user ? (
                <Navigate to="/app" replace />
              ) : (
                <AuthPage key={path} register={path === 'register'} setUser={setUser} />
              )
            }
          />
        ))}
        <Route
          path="/app/*"
          element={
            !ready ? (
              <div className="loading">Opening workspace…</div>
            ) : user ? (
              <Workspace user={user} setUser={setUser} />
            ) : bootError ? (
              <ErrorBox message={bootError} retry={load} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster theme={theme} position="bottom-right" richColors />
    </>
  )
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
