import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Field, controlClass } from '../components/Field'
import { useAuth } from '../features/auth/AuthContext'
import { readError } from '../services/axios'

const demos = [
  ['Nova · player', 'nova@spectrashop.dev', 'Player#12345'],
  ['Mica · staff', 'mica@spectrashop.dev', 'Staff#12345'],
  ['Quinn · admin', 'quinn@spectrashop.dev', 'Admin#12345'],
]

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ login: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event, override) {
    event?.preventDefault()
    const body = override || form
    setBusy(true)
    setError('')
    try {
      await login(body.login, body.password)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(readError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-4xl">Sign in</h1>
      <p className="mt-2 text-mute">Callsign or email. Clearance comes from your roles, not from a checkbox in the browser.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Callsign or email">
          <input className={controlClass} value={form.login} onChange={(event) => setForm({ ...form, login: event.target.value })} autoComplete="username" />
        </Field>
        <Field label="Password">
          <input type="password" className={controlClass} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="current-password" />
        </Field>
        {error && <p className="text-sm text-rose">{error}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-full bg-lime py-3 font-semibold text-ink disabled:opacity-60">
          {busy ? 'Checking…' : 'Enter'}
        </button>
      </form>
      <div className="mt-6 flex flex-wrap gap-2">
        {demos.map(([label, loginName, password]) => (
          <button key={label} type="button" className="rounded-full border border-line px-3 py-1.5 text-sm" onClick={(event) => submit(event, { login: loginName, password })}>
            {label}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-mute">New here? <Link to="/register" className="text-lime">Create a callsign</Link></p>
    </div>
  )
}
