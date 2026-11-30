import { Link } from 'react-router-dom'
import { useCart } from '../features/cart/CartContext'
import { estimate } from '../lib/quote'
import { rupees } from '../lib/money'

export function LoadoutPage() {
  const { items, setQuantity, remove } = useCart()
  const quote = estimate(items, 0, false)

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-line p-8">
        <h1 className="text-3xl">The loadout is empty.</h1>
        <p className="mt-2 text-mute">The floor is stocked.</p>
        <Link to="/" className="mt-4 inline-block text-lime">Browse the floor</Link>
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
      <div className="space-y-3">
        <h1 className="text-3xl">Loadout</h1>
        {items.map((item) => (
          <div key={item.productId} className="flex gap-4 rounded-2xl border border-line bg-panel p-3">
            <img src={item.imageUrl} alt="" className="h-20 w-24 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{item.name}</p>
              <p className="text-sm text-mute">{item.category} · {item.xpReward} XP</p>
              <div className="mt-2 flex items-center gap-2">
                <button type="button" className="h-8 w-8 rounded-full border border-line" onClick={() => setQuantity(item.productId, item.quantity - 1)}>-</button>
                <span>{item.quantity}</span>
                <button type="button" className="h-8 w-8 rounded-full border border-line" onClick={() => setQuantity(item.productId, item.quantity + 1)}>+</button>
                <button type="button" className="ml-2 text-sm text-mute" onClick={() => remove(item.productId)}>Remove</button>
              </div>
            </div>
            <p className="text-lime">{rupees(item.price * item.quantity)}</p>
          </div>
        ))}
      </div>
      <aside className="h-fit rounded-3xl border border-line bg-panel p-5">
        <p className="text-sm text-mute">Gear XP if this clears</p>
        <p className="text-3xl text-lime">{quote.xp}</p>
        {quote.squad && <p className="mt-2 text-sm text-cyan">Squad bonus is in that number. Three or more pieces add 40 XP.</p>}
        <p className="mt-4 text-2xl">{rupees(quote.subtotal)}</p>
        <Link to="/checkout" className="mt-5 block rounded-full bg-lime py-3 text-center font-semibold text-ink">
          Pay the drop
        </Link>
      </aside>
    </div>
  )
}
