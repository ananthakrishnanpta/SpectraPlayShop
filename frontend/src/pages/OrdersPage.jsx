import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { api, readError } from '../services/axios'
import { can, Permission } from '../lib/access'
import { rupees } from '../lib/money'

export function OrdersPage() {
  const { player, ready } = useAuth()
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    if (!player) return
    api.get('/orders')
      .then((response) => {
        setOrders(response.data)
        setStatus('ready')
      })
      .catch((err) => {
        setError(readError(err))
        setStatus('error')
      })
  }, [player])

  if (!ready) return <p className="text-mute">Checking clearance…</p>
  if (!player) return <Navigate to="/login" state={{ from: '/orders' }} replace />

  const manage = can(player, Permission.ORDER_MANAGE)

  return (
    <div>
      <h1 className="text-3xl">{manage ? 'Every drop' : 'Your drops'}</h1>
      <p className="mt-2 text-sm text-mute">
        {manage ? 'Staff clearance shows every order, not only yours.' : 'Players only see their own orders.'}
      </p>
      {status === 'loading' && <p className="mt-6 text-mute">Loading drops…</p>}
      {status === 'error' && <p className="mt-6">{error}</p>}
      {status === 'ready' && orders.length === 0 && <p className="mt-6 text-mute">No paid or held drops yet.</p>}
      <div className="mt-6 space-y-3">
        {orders.map((order) => (
          <Link key={order.id} to={`/orders/${order.id}`} className="block rounded-2xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium">{order.code}</p>
              <p className="text-lime">{rupees(order.totalAmount)}</p>
            </div>
            <p className="mt-1 text-sm text-mute">{order.status} · {order.paymentMode}{manage ? ` · ${order.buyer}` : ''}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
