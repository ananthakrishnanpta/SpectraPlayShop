import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { api, readError } from '../services/axios'
import { rupees } from '../lib/money'

export function OrderPage() {
  const { id } = useParams()
  const location = useLocation()
  const result = location.state?.result
  const { player, ready } = useAuth()
  const [order, setOrder] = useState(result?.order || null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!player || result?.order) return
    api.get(`/orders/${id}`)
      .then((response) => setOrder(response.data))
      .catch((err) => setError(readError(err)))
  }, [player, id, result])

  if (!ready) return <p className="text-mute">Checking clearance…</p>
  if (!player) return <Navigate to="/login" replace />
  if (error) return <p>{error}</p>
  if (!order) return <p className="text-mute">Loading the drop…</p>

  return (
    <div className="mx-auto max-w-2xl">
      {result && !result.alreadySettled && (
        <div className="mb-6 rounded-3xl border border-lime/50 bg-panel p-5">
          <p className="text-xs uppercase tracking-[0.16em] text-lime">Drop cleared</p>
          <h1 className="mt-2 text-3xl">{result.player.title} · {result.xpFromGear} gear XP</h1>
          {result.xpFromQuests > 0 && <p className="mt-2 text-cyan">Quest XP {result.xpFromQuests}. {result.questsUnlocked.join(', ')}.</p>}
          <p className="mt-2 text-sm text-mute">Shards from the spend: {result.coinsFromOrder}. Balance {result.player.coins}.</p>
        </div>
      )}
      <h1 className="text-3xl">{order.code}</h1>
      <p className="mt-2 text-sm text-mute">{order.status} · {order.paymentMode} · {order.buyer}</p>
      <ul className="mt-6 space-y-3">
        {order.items.map((item) => (
          <li key={`${item.productId}-${item.name}`} className="flex justify-between gap-3 rounded-2xl border border-line bg-panel p-3">
            <span>{item.quantity} × {item.name}</span>
            <span>{rupees(Number(item.unitPrice) * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-right text-xl text-lime">{rupees(order.totalAmount)}</p>
      {order.razorpayPaymentId && <p className="mt-2 text-right text-xs text-mute">{order.razorpayPaymentId}</p>}
      <Link to="/orders" className="mt-6 inline-block text-sm text-lime">All drops</Link>
    </div>
  )
}
