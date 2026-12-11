import React, { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import {
  X,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  CalendarDays,
  Activity,
} from 'lucide-react'
import { money, monthLabel } from '../../shared/rules'
export const pct = (value) =>
  value == null ? 'N/A' : Number(value.toFixed(1)).toLocaleString('en-IN') + '%'
export const iconProps = { size: 18, strokeWidth: 1.7 }
export function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand" aria-label="Finora home">
      <img src="/finora.svg" alt="" />
      Finora<span>.</span>
    </Link>
  )
}
export function Month({ value, onChange }) {
  return (
    <label className="month-control">
      <CalendarDays size={15} />
      <span>{monthLabel(value)}</span>
      <input
        aria-label="Reporting month"
        type="month"
        required
        value={value}
        onChange={(e) => e.target.value && onChange(e.target.value)}
      />
    </label>
  )
}
export function Modal({ title, children, close }) {
  const ref = useRef(null),
    titleId = useId(),
    reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current,
      previous = document.activeElement
    el.showModal()
    return () => {
      el.close()
      previous?.focus()
    }
  }, [])
  return (
    <dialog
      aria-labelledby={titleId}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const b = ref.current.getBoundingClientRect()
          if (
            e.clientX < b.left ||
            e.clientX > b.right ||
            e.clientY < b.top ||
            e.clientY > b.bottom
          )
            close()
        }
      }}
    >
      <motion.div initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        <div className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button className="iconbtn" onClick={close} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        {children}
      </motion.div>
    </dialog>
  )
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Wallet size={24} />
      <p>{children}</p>
    </div>
  )
}
export function ErrorBox({ message, retry }) {
  return (
    <div className="errorbox" role="alert">
      {message}
      {retry && <button onClick={retry}>Retry</button>}
    </div>
  )
}
export function Spark({ values, color }) {
  const id = useId().replace(/:/g, ''),
    lo = Math.min(...values),
    hi = Math.max(...values)
  const pts = values.map((v, i) => [
    (i * 100) / Math.max(1, values.length - 1),
    30 - ((v - lo) / (hi - lo || 1)) * 23,
  ])
  const line = pts.map((p) => p.join(',')).join(' ')
  return (
    <svg aria-hidden="true" className="spark" viewBox="0 0 102 36" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".23" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={'0,36 ' + line + ' 100,36'} fill={'url(#' + id + ')'} />
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}
const stats = [
  ['income', 'Monthly income', ArrowDownLeft, 'green'],
  ['expenses', 'Monthly expenses', ArrowUpRight, 'pink'],
  ['net', 'Net savings', PiggyBank, 'purple'],
]
export function Stats({ data }) {
  const wide = stats.some(([key]) => Math.abs(data[key]) >= 100000000)
  return (
    <div className={wide ? 'stats large-figures' : 'stats'}>
      {stats.map(([key, label, Icon, tone]) => (
        <article className={'stat ' + tone} key={key}>
          <div className="stat-label">
            <span className="icon-tile">
              <Icon size={17} />
            </span>
            {label}
          </div>
          <div className="stat-amount">{money(data[key])}</div>
          <Spark values={data.trend.map((t) => t[key])} color={'var(--' + tone + ')'} />
          <div className="stat-foot">
            <span className="delta">
              {data.changes[key] == null
                ? 'N/A'
                : (data.changes[key] >= 0 ? '↗ +' : '↘ ') + pct(data.changes[key])}
            </span>{' '}
            vs last month
          </div>
        </article>
      ))}
    </div>
  )
}
export function Heading({ kicker, title, children, subtitle }) {
  return (
    <div className="heading">
      <div>
        {kicker && (
          <div className="eyebrow">
            <i />
            {kicker}
          </div>
        )}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="heading-actions">{children}</div>
    </div>
  )
}
export function Terrain() {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    function draw() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = w * dpr
      canvas.height = h * dpr
      const ctx = canvas.getContext('2d')
      ctx.scale(dpr, dpr)
      const glow = ctx.createRadialGradient(w * 0.62, h * 0.6, 0, w * 0.62, h * 0.6, w * 0.54)
      glow.addColorStop(0, 'rgba(20,132,104,.24)')
      glow.addColorStop(1, 'rgba(11,18,30,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)
      function point(x, z) {
        const ridge = 0.16 + 0.2 * Math.sin(x * 5.8 + 1.3) + 0.2 * Math.sin(x * 10.3 - 0.9)
        const peak =
          Math.exp(-Math.pow((z - ridge) / 0.35, 2)) *
          (0.28 + 0.6 * Math.pow(Math.sin(x * 3.4 - 0.35), 2))
        const ripple = Math.sin(x * 12 + z * 4) * 0.035 + Math.sin(z * 11 - x * 6) * 0.016
        return [
          (x * 0.9 + 0.13 * z + 0.01) * w,
          (0.57 + z * 0.31 - x * 0.12 - peak * 0.48 + ripple) * h,
        ]
      }
      for (let j = 0; j <= 85; j++) {
        const z = -1 + j / 42.5
        ctx.beginPath()
        for (let k = 0; k <= 160; k++) {
          const [px, py] = point(k / 160, z)
          if (k === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        const a = 0.16 + 0.61 * Math.pow(Math.sin((Math.PI * j) / 85), 0.8)
        ctx.strokeStyle = 'rgba(90,234,186,' + a + ')'
        ctx.lineWidth = 0.76
        ctx.stroke()
      }
      for (let k = 0; k <= 85; k++) {
        ctx.beginPath()
        for (let j = 0; j <= 85; j++) {
          const [px, py] = point(k / 85, -1 + j / 42.5)
          if (!j) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.strokeStyle = 'rgba(106,238,203,.14)'
        ctx.lineWidth = 0.55
        ctx.stroke()
      }
    }
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    draw()
    return () => observer.disconnect()
  }, [])
  return (
    <div className="terrain" aria-hidden="true">
      <div className="terrain-grid" />
      <canvas ref={ref} />
    </div>
  )
}
export function ChartTitle({ icon: Icon = Activity, title, subtitle, children }) {
  return (
    <div className="chart-head">
      <div className="chart-title">
        <span className="chart-icon">
          <Icon size={17} />
        </span>
        <div>
          <h3>{title}</h3>
          {subtitle && <small>{subtitle}</small>}
        </div>
      </div>
      {children}
    </div>
  )
}
