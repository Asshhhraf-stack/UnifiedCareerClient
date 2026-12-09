import { useState, useEffect } from 'react'
import './App.css'
import { MALAYSIA_STATES, PACKAGE_TYPES, COURIER_META } from './constants'

const INITIAL_FORM = {
  package_type: 'parcel',
  origin_postcode: '',
  origin_state: '',
  destination_postcode: '',
  destination_state: '',
  weight: '',
  length: '',
  width: '',
  height: '',
  item_value: '',
}

function validate(form) {
  const errors = {}
  const postcodeOk = (v) => /^\d{5}$/.test(v)

  if (!postcodeOk(form.origin_postcode))
    errors.origin_postcode = 'Postcode must be exactly 5 digits.'
  if (!form.origin_state) errors.origin_state = 'Please select a state.'
  if (!postcodeOk(form.destination_postcode))
    errors.destination_postcode = 'Postcode must be exactly 5 digits.'
  if (!form.destination_state) errors.destination_state = 'Please select a state.'

  const weight = Number(form.weight)
  if (form.weight === '' || Number.isNaN(weight)) {
    errors.weight = 'Weight is required.'
  } else if (weight <= 0) {
    errors.weight = 'Weight must be greater than 0.'
  } else if (weight > 30) {
    errors.weight = 'Weight must not exceed 30 kg.'
  }

  for (const dim of ['length', 'width', 'height']) {
    const val = Number(form[dim])
    if (form[dim] === '' || Number.isNaN(val) || val <= 0) {
      errors[dim] = 'Must be > 0.'
    }
  }

  if (form.item_value !== '') {
    const iv = Number(form.item_value)
    if (Number.isNaN(iv) || iv < 0) errors.item_value = 'Must be 0 or more.'
  }

  return errors
}

function buildPayload(form) {
  const payload = {
    package_type: form.package_type,
    origin: {
      postcode: form.origin_postcode,
      state: form.origin_state,
    },
    destination: {
      postcode: form.destination_postcode,
      state: form.destination_state,
    },
    package: {
      weight: Number(form.weight),
      dimensions: {
        length: Number(form.length),
        width: Number(form.width),
        height: Number(form.height),
      },
    },
  }
  if (form.item_value !== '') {
    payload.package.item_value = Number(form.item_value)
  }
  return payload
}

function formatRate(rate) {
  if (rate === null || rate === undefined) return 'N/A'
  if (typeof rate === 'number') return `RM ${rate.toFixed(2)}`
  return String(rate)
}

function IconPackage() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

function IconMapPin() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path d="M12 21s7-4.5 7-11a7 7 0 10-14 0c0 6.5 7 11 7 11z" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function IconSwap() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconTheme({ dark }) {
  return dark ? (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function App() {
  const [theme, setTheme] = useState(getInitialTheme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch { /* ignore */ }
  }, [theme])

  const swapRoute = () =>
    setForm((f) => ({
      ...f,
      origin_postcode: f.destination_postcode,
      origin_state: f.destination_state,
      destination_postcode: f.origin_postcode,
      destination_state: f.origin_state,
    }))

  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [results, setResults] = useState(null)

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
    setResults(null)

    const validationErrors = validate(form)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    setLoading(true)
    try {
      const res = await fetch('/api/v1/get-rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload(form)),
      })

      const data = await res.json().catch(() => null)

      if (!res.ok) {
        if (res.status === 429) {
          setApiError(
            (data && data.message) ||
              'Too many requests. Please try again in a minute.',
          )
        } else if (data && data.detail) {
          setApiError(
            typeof data.detail === 'string'
              ? data.detail
              : JSON.stringify(data.detail),
          )
        } else {
          setApiError(`Request failed (HTTP ${res.status}).`)
        }
        return
      }

      setResults(data.data || [])
    } catch {
      setApiError(
        'Could not reach the API. Make sure the backend is running on port 8080.',
      )
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setForm(INITIAL_FORM)
    setErrors({})
    setApiError('')
    setResults(null)
  }

  const cheapest =
    results && results.length
      ? results.reduce((min, r) => {
          const rate = typeof r.rate === 'number' ? r.rate : Infinity
          const minRate = typeof min.rate === 'number' ? min.rate : Infinity
          return rate < minRate ? r : min
        })
      : null

  const numericRates =
    results?.filter((r) => typeof r.rate === 'number').map((r) => r.rate) || []
  const maxRate = numericRates.length ? Math.max(...numericRates) : null
  const minRate = numericRates.length ? Math.min(...numericRates) : null
  const savings =
    cheapest && typeof cheapest.rate === 'number' && maxRate !== null
      ? maxRate - cheapest.rate
      : 0

  const hasRoute =
    form.origin_postcode && form.origin_state &&
    form.destination_postcode && form.destination_state

  return (
    <div className="app">
      <nav className="navbar">
        <div className="navbar-inner">
          <div className="navbar-brand">
            <span className="navbar-logo" aria-hidden="true">
              <IconPackage />
            </span>
            <div>
              <span className="navbar-title">Unified Rates</span>
              <span className="navbar-sub">Malaysia Courier Comparison</span>
            </div>
          </div>
          <div className="navbar-actions">
            <span className="live-pill"><span className="live-dot" />Live rates</span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Toggle dark mode"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            >
              <IconTheme dark={theme === 'dark'} />
            </button>
          </div>
        </div>
      </nav>

      <div className="hero">
        <span className="hero-eyebrow">✦ One request · Three couriers</span>
        <h1>
          Ship smarter. <span className="grad">Compare rates</span> instantly.
        </h1>
        <p>
          Live postage quotes from City-Link, J&amp;T Express and Pos Laju —
          find the cheapest option in seconds.
        </p>
        <div className="hero-couriers">
          {Object.values(COURIER_META).map((c) => (
            <span className="hero-chip" key={c.name}>
              <img src={c.logo} alt="" />
              {c.name}
            </span>
          ))}
        </div>
      </div>

      <main className="main">
        <section className="panel form-panel">
          <div className="panel-header">
            <h2>Shipment details</h2>
            <span className="panel-badge">Step 1</span>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field-label">Package type</label>
              <div className="type-grid" role="group" aria-label="Package type">
                {PACKAGE_TYPES.map((t) => (
                  <button
                    type="button"
                    key={t.value}
                    className={`type-card ${form.package_type === t.value ? 'active' : ''}`}
                    onClick={() =>
                      setForm((f) => ({ ...f, package_type: t.value }))
                    }
                  >
                    <span className="type-card-label">{t.label}</span>
                    <span className="type-card-desc">{t.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="route-section">
              <div className="route-block">
                <div className="route-label">
                  <IconMapPin />
                  <span>Origin</span>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="origin_postcode">Postcode</label>
                    <input
                      id="origin_postcode"
                      inputMode="numeric"
                      maxLength={5}
                      placeholder="77400"
                      value={form.origin_postcode}
                      onChange={update('origin_postcode')}
                      className={errors.origin_postcode ? 'invalid' : ''}
                    />
                    {errors.origin_postcode && (
                      <span className="field-error">{errors.origin_postcode}</span>
                    )}
                  </div>
                  <div className="field">
                    <label htmlFor="origin_state">State</label>
                    <select
                      id="origin_state"
                      value={form.origin_state}
                      onChange={update('origin_state')}
                      className={errors.origin_state ? 'invalid' : ''}
                    >
                      <option value="">Select state</option>
                      {MALAYSIA_STATES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {errors.origin_state && (
                      <span className="field-error">{errors.origin_state}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="route-divider">
                <button
                  type="button"
                  className="swap-btn"
                  onClick={swapRoute}
                  aria-label="Swap origin and destination"
                  title="Swap origin and destination"
                >
                  <IconSwap />
                </button>
              </div>

              <div className="route-block">
                <div className="route-label">
                  <IconMapPin />
                  <span>Destination</span>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="destination_postcode">Postcode</label>
                    <input
                      id="destination_postcode"
                      inputMode="numeric"
                      maxLength={5}
                      placeholder="47130"
                      value={form.destination_postcode}
                      onChange={update('destination_postcode')}
                      className={errors.destination_postcode ? 'invalid' : ''}
                    />
                    {errors.destination_postcode && (
                      <span className="field-error">{errors.destination_postcode}</span>
                    )}
                  </div>
                  <div className="field">
                    <label htmlFor="destination_state">State</label>
                    <select
                      id="destination_state"
                      value={form.destination_state}
                      onChange={update('destination_state')}
                      className={errors.destination_state ? 'invalid' : ''}
                    >
                      <option value="">Select state</option>
                      {MALAYSIA_STATES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {errors.destination_state && (
                      <span className="field-error">{errors.destination_state}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="package-section">
              <div className="route-label">
                <IconPackage />
                <span>Package dimensions</span>
              </div>

              <div className="field">
                <label htmlFor="weight">Weight (kg)</label>
                <input
                  id="weight"
                  type="number"
                  step="0.01"
                  min="0"
                  max="30"
                  placeholder="e.g. 2.5"
                  value={form.weight}
                  onChange={update('weight')}
                  className={errors.weight ? 'invalid' : ''}
                />
                {errors.weight && <span className="field-error">{errors.weight}</span>}
              </div>

              <label className="dims-label">Dimensions (cm)</label>
              <div className="dims-grid">
                {['length', 'width', 'height'].map((dim) => (
                  <div className="field" key={dim}>
                    <label htmlFor={dim}>{dim.charAt(0).toUpperCase() + dim.slice(1)}</label>
                    <input
                      id={dim}
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="0"
                      value={form[dim]}
                      onChange={update(dim)}
                      className={errors[dim] ? 'invalid' : ''}
                    />
                    {errors[dim] && <span className="field-error">{errors[dim]}</span>}
                  </div>
                ))}
              </div>

              <div className="field">
                <label htmlFor="item_value">
                  Declared value (RM)
                  <span className="optional">Optional — for J&amp;T insurance</span>
                </label>
                <input
                  id="item_value"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 1000"
                  value={form.item_value}
                  onChange={update('item_value')}
                  className={errors.item_value ? 'invalid' : ''}
                />
                {errors.item_value && (
                  <span className="field-error">{errors.item_value}</span>
                )}
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? (
                  <>
                    <span className="btn-spinner" aria-hidden="true" />
                    Fetching rates…
                  </>
                ) : (
                  'Compare rates'
                )}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleReset}
                disabled={loading}
              >
                Clear form
              </button>
            </div>
          </form>
        </section>

        <section className="panel results-panel">
          <div className="panel-header">
            <h2>Rate comparison</h2>
            <span className="panel-badge">Step 2</span>
          </div>

          {hasRoute && (
            <div className="route-summary">
              <span className="route-point">
                {form.origin_postcode}, {form.origin_state}
              </span>
              <span className="route-arrow" aria-hidden="true">→</span>
              <span className="route-point">
                {form.destination_postcode}, {form.destination_state}
              </span>
              {form.weight && (
                <span className="route-meta">{form.weight} kg</span>
              )}
            </div>
          )}

          {apiError && (
            <div className="alert alert-error" role="alert">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                <path d="M12 8v5M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              {apiError}
            </div>
          )}

          {loading && (
            <>
              <ul className="skeleton-list" aria-hidden="true">
                <li className="skeleton" />
                <li className="skeleton" />
                <li className="skeleton" />
              </ul>
              <div className="state-box state-loading" role="status">
                <p>Querying courier APIs…</p>
                <span className="state-hint">This may take a few seconds</span>
              </div>
            </>
          )}

          {!loading && !apiError && !results && (
            <div className="state-box">
              <div className="state-icon" aria-hidden="true">
                <IconPackage />
              </div>
              <p>Enter shipment details and click <strong>Compare rates</strong></p>
              <span className="state-hint">Results from 3 couriers will appear here</span>
            </div>
          )}

          {!loading && results && results.length > 0 && (
            <>
              {cheapest && typeof cheapest.rate === 'number' && (
                <div className="best-deal">
                  <div className="best-deal-info">
                    <span className="best-deal-label">Best price</span>
                    <span className="best-deal-courier">
                      {COURIER_META[cheapest.courier]?.name || cheapest.courier}
                    </span>
                  </div>
                  <div className="best-deal-price">
                    <span className="best-deal-amount">{formatRate(cheapest.rate)}</span>
                    {savings > 0 && (
                      <span className="best-deal-save">Save RM {savings.toFixed(2)}</span>
                    )}
                  </div>
                </div>
              )}

              <ul className="rate-list">
                {[...results]
                  .sort((a, b) =>
                    (typeof a.rate === 'number' ? a.rate : Infinity) -
                    (typeof b.rate === 'number' ? b.rate : Infinity))
                  .map((r, i) => {
                  const meta = COURIER_META[r.courier] || {
                    name: r.courier,
                    abbr: r.courier.slice(0, 2).toUpperCase(),
                    color: '#64748b',
                    bg: '#f1f5f9',
                  }
                  const isCheapest = cheapest && cheapest.courier === r.courier
                  const unavailable = typeof r.rate !== 'number'
                  const barWidth =
                    !unavailable && maxRate && minRate && maxRate > minRate
                      ? 40 + ((r.rate - minRate) / (maxRate - minRate)) * 60
                      : unavailable ? 0 : 100

                  return (
                    <li
                      key={r.courier}
                      className={`rate-item ${isCheapest ? 'is-best' : ''} ${unavailable ? 'is-na' : ''}`}
                      style={{ '--brand': meta.color, '--brand-bg': meta.bg, animationDelay: `${i * 60}ms` }}
                    >
                      <div className="rate-brand" style={{ background: meta.bg }}>
                        {meta.logo ? (
                          <img
                            src={meta.logo}
                            alt={meta.name}
                            className="rate-brand-logo"
                          />
                        ) : (
                          <span className="rate-brand-fallback" style={{ color: meta.color }}>
                            {meta.abbr}
                          </span>
                        )}
                      </div>
                      <div className="rate-body">
                        <div className="rate-top">
                          <span className="rate-name">
                            {meta.name}
                            {isCheapest && <span className="rate-tag">Lowest</span>}
                          </span>
                          <span className="rate-price">{formatRate(r.rate)}</span>
                        </div>
                        {!unavailable && (
                          <div className="rate-bar-track">
                            <div
                              className="rate-bar-fill"
                              style={{ width: `${barWidth}%`, background: meta.color }}
                            />
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}

          {!loading && results && results.length === 0 && (
            <div className="state-box">
              <p>No rates returned for this request.</p>
              <span className="state-hint">Try adjusting package details</span>
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>Live rates from courier services · Rate limit: 10 requests/min</p>
      </footer>
    </div>
  )
}

export default App
