import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useParams } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { useCart } from '../features/cart/CartContext'
import { useProduct } from '../features/products/hooks/useProduct'
import { api } from '../services/axios'
import { rarityClass } from '../lib/access'
import { rupees } from '../lib/money'

export function ProductPage() {
  const { id } = useParams()
  const { product, status, error } = useProduct(id)
  const { add } = useCart()
  const { player, setPlayer } = useAuth()

  useEffect(() => {
    if (!player || !product) return
    api.post(`/player/scout/${product.id}`).then((response) => setPlayer(response.data)).catch(() => {})
  }, [player?.id, product?.id])

  if (status === 'loading') return <p className="text-mute">Finding that piece…</p>
  if (status === 'error') return <p>{error}</p>

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <img src={product.imageUrl} alt={product.name} className={`rounded-3xl border-2 bg-panel ${rarityClass[product.rarity] || 'border-line'}`} />
      <div>
        <Link to="/" className="text-sm text-mute">Back to the floor</Link>
        <p className="mt-4 text-xs uppercase tracking-[0.18em] text-cyan">{product.category} · {product.rarity}</p>
        <h1 className="mt-2 text-4xl">{product.name}</h1>
        <p className="mt-2 text-mute">{product.brand}</p>
        <p className="mt-4 text-lg">{product.description}</p>
        <p className="mt-6 text-3xl text-lime">{rupees(product.price)}</p>
        <p className="mt-1 text-sm text-cyan">{product.xpReward} XP on a paid drop · {product.stockQuantity} in the rack</p>
        <button
          type="button"
          disabled={product.stockQuantity < 1}
          onClick={() => add(product)}
          className="mt-6 rounded-full bg-lime px-5 py-3 font-semibold text-ink disabled:bg-line disabled:text-mute"
        >
          {product.stockQuantity < 1 ? 'Out of the rack' : 'Add to loadout'}
        </button>
      </div>
    </div>
  )
}
