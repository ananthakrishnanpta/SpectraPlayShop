import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProductCard } from '../features/products/components/ProductCard'
import { useProducts } from '../features/products/hooks/useProduct'
import { useAuth } from '../features/auth/AuthContext'
import { useCart } from '../features/cart/CartContext'

export function ArcadePage() {
  const { products, status, error, reload } = useProducts()
  const { add } = useCart()
  const { player } = useAuth()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')

  const categories = useMemo(() => {
    return ['All', ...new Set(products.map((product) => product.category))]
  }, [products])

  const visible = products.filter((product) => {
    const matchesCategory = category === 'All' || product.category === category
    const haystack = `${product.name} ${product.brand} ${product.description}`.toLowerCase()
    return matchesCategory && haystack.includes(query.trim().toLowerCase())
  })

  const nextQuest = player?.quests?.find((quest) => !quest.completed)

  return (
    <div className="space-y-8">
      <section className="grid items-stretch gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-cyan">Floor 04 · open loadouts</p>
          <h1 className="mt-3 max-w-xl text-4xl leading-tight text-fog sm:text-6xl">
            Gear that ranks up with you.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-mute">
            Headsets, boards, mice, and screens with loot rarities. Clear a quest, bank XP, and pay the drop with a Razorpay test checkout.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#floor" className="rounded-full bg-lime px-4 py-2 font-semibold text-ink">Browse the floor</a>
            <Link to="/loadout" className="rounded-full border border-line px-4 py-2">Open loadout</Link>
          </div>
        </div>
        <aside className="rounded-3xl border border-line bg-panel p-5">
          <p className="text-xs uppercase tracking-[0.16em] text-mute">Next quest</p>
          {player && nextQuest ? (
            <>
              <h2 className="mt-2 text-2xl">{nextQuest.title}</h2>
              <p className="mt-2 text-sm text-mute">{nextQuest.detail}</p>
              <p className="mt-4 text-sm text-cyan">{nextQuest.progress}/{nextQuest.goal} · {nextQuest.xp} XP</p>
            </>
          ) : (
            <>
              <h2 className="mt-2 text-2xl">{player ? 'Board is clear' : 'Sign in to bank XP'}</h2>
              <p className="mt-2 text-sm text-mute">
                {player
                  ? 'Every paid drop still adds gear XP and shards.'
                  : 'Nova, Mica, and Quinn are already on the floor. Each one has a different clearance.'}
              </p>
              {!player && <Link to="/login" className="mt-4 inline-block text-sm text-lime">Enter a callsign</Link>}
            </>
          )}
        </aside>
      </section>

      <section id="floor" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the floor"
            className="w-full rounded-full border border-line bg-panel px-4 py-2 sm:max-w-xs"
          />
          <div className="flex gap-2 overflow-x-auto">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${category === item ? 'bg-fog text-ink' : 'border border-line text-mute'}`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        {status === 'loading' && <p className="text-mute">Pulling the rack…</p>}
        {status === 'error' && (
          <div className="rounded-2xl border border-rose/40 bg-panel p-4">
            <p>{error}</p>
            <button type="button" onClick={reload} className="mt-3 text-sm text-lime">Try again</button>
          </div>
        )}
        {status === 'ready' && visible.length === 0 && (
          <p className="text-mute">Nothing on the floor matches that. Try another chip.</p>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} onAdd={add} />
          ))}
        </div>
      </section>
    </div>
  )
}
