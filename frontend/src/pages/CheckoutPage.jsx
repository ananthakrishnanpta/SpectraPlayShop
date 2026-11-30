import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { TestCheckout } from '../components/TestCheckout'
import { useAuth } from '../features/auth/AuthContext'
import { useCart } from '../features/cart/CartContext'
import { api, readError } from '../services/axios'
import { estimate } from '../lib/quote'
import { rupees } from '../lib/money'
import { openRazorpay } from '../lib/razorpay'

export function CheckoutPage() {
  const { player, ready, setPlayer } = useAuth()
  const { items, clear } = useCart()
  const navigate = useNavigate()
  const [spend, setSpend] = useState(false)
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!ready) return <p className="text-mute">Checking clearance…</p>
  if (!player) return <Navigate to="/login" state={{ from: '/checkout' }} replace />
  if (items.length === 0) {
    return (
      <div>
        <h1 className="text-3xl">Nothing to pay.</h1>
        <Link to="/" className="mt-3 inline-block text-lime">Back to the floor</Link>
      </div>
    )
  }

  const quote = estimate(items, player.coins, spend)

  function finish(result) {
    setPlayer(result.player)
    clear()
    navigate(`/orders/${result.order.id}`, { state: { result } })
  }

  async function release(id) {
    try {
      await api.post('/payments/cancel', { dbOrderId: id })
    } catch (err) {
      setError(readError(err))
    } finally {
      setSession(null)
    }
  }

  async function capture(outcome) {
    const { data } = await api.post('/payments/test-capture', {
      dbOrderId: session.dbOrderId,
      outcome,
    })
    if (outcome === 'failed') {
      setSession(null)
      setError('The test card was declined. Stock and shards are back.')
      return
    }
    finish(data)
  }

  async function start() {
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/payments/orders', {
        spendShards: spend,
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
      })
      setSession(data)
      if (data.mode === 'razorpay') {
        await openRazorpay({
          session: data,
          player,
          onPaid: async (response) => {
            const result = await api.post('/payments/verify', {
              dbOrderId: data.dbOrderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            })
            finish(result.data)
          },
          onDismiss: () => release(data.dbOrderId),
        })
      }
    } catch (err) {
      setError(readError(err))
      setSession(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl">Pay the drop</h1>
      <ul className="mt-4 space-y-2 text-sm text-mute">
        {items.map((item) => (
          <li key={item.productId} className="flex justify-between gap-3">
            <span>{item.quantity} × {item.name}</span>
            <span>{rupees(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <label className="mt-5 flex items-start gap-3 rounded-2xl border border-line bg-panel p-4 text-sm">
        <input type="checkbox" checked={spend} onChange={(event) => setSpend(event.target.checked)} className="mt-1" />
        <span>
          Cash in shards, up to 10% of the loadout. You have {player.coins}. This estimate spends {quote.shards}.
        </span>
      </label>
      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupees(quote.subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Shards</dt><dd>-{rupees(quote.shards)}</dd></div>
        <div className="flex justify-between text-lg text-lime"><dt>Due</dt><dd>{rupees(quote.total)}</dd></div>
        <div className="flex justify-between text-cyan"><dt>Gear XP</dt><dd>{quote.xp}</dd></div>
      </dl>
      {error && <p className="mt-4 text-sm text-rose">{error}</p>}
      <button type="button" disabled={busy} onClick={start} className="mt-6 w-full rounded-full bg-lime py-3 font-semibold text-ink disabled:opacity-60">
        {busy ? 'Opening checkout…' : 'Pay with Razorpay test'}
      </button>
      <p className="mt-3 text-xs text-mute">The charge is created on the server. The button only opens the checkout for that amount.</p>
      {session?.mode === 'test' && (
        <TestCheckout
          session={session}
          onSuccess={() => capture('success')}
          onFail={() => capture('failed')}
          onClose={() => release(session.dbOrderId)}
        />
      )}
    </div>
  )
}
