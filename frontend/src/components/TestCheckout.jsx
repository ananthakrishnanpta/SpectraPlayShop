import { useState } from 'react'
import { rupees } from '../lib/money'

const SUCCESS = '4111111111111111'
const FAILURE = '4000000000000002'

export function TestCheckout({ session, onSuccess, onFail, onClose }) {
  const [card, setCard] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function pay(event) {
    event.preventDefault()
    const digits = card.replace(/\s+/g, '')
    const [month, year] = expiry.split('/').map((part) => Number(part))
    const now = new Date()
    const current = now.getFullYear() % 100 * 12 + now.getMonth()
    const given = year * 12 + (month - 1)
    if (![SUCCESS, FAILURE].includes(digits) || !month || !year || given < current || cvv.length < 3) {
      setError('Use 4111 1111 1111 1111 to clear, or 4000 0000 0000 0002 to fail. Any future expiry and a 3-digit CVV.')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (digits === FAILURE) await onFail()
      else await onSuccess()
    } catch (err) {
      setError(err?.response?.data?.message || 'The test gateway did not settle.')
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <form onSubmit={pay} className="w-full max-w-md rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Razorpay test checkout</p>
            <h2 className="mt-1 text-2xl font-semibold">SpectraShop</h2>
          </div>
          <button type="button" onClick={onClose} className="text-sm text-slate-500">Close</button>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Local stand-in for Razorpay test mode. Add <span className="font-medium">RAZORPAY_KEY_ID</span> and <span className="font-medium">RAZORPAY_KEY_SECRET</span> to open the official modal instead.
        </p>
        <p className="mt-4 text-3xl font-semibold">{rupees(session.total)}</p>
        <label className="mt-4 block text-sm">
          Card number
          <input value={card} onChange={(event) => setCard(event.target.value)} inputMode="numeric" autoComplete="cc-number" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="4111 1111 1111 1111" />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="text-sm">
            Expiry
            <input value={expiry} onChange={(event) => setExpiry(event.target.value)} autoComplete="cc-exp" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="12/30" />
          </label>
          <label className="text-sm">
            CVV
            <input value={cvv} onChange={(event) => setCvv(event.target.value)} autoComplete="cc-csc" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="123" />
          </label>
        </div>
        {error && <p className="mt-3 text-sm text-rose-700">{error}</p>}
        <button type="submit" disabled={busy} className="mt-5 w-full rounded-xl bg-slate-900 py-3 font-semibold text-white disabled:opacity-60">
          {busy ? 'Settling…' : 'Pay'}
        </button>
      </form>
    </div>
  )
}
