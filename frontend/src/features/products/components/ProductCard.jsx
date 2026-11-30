import { Link } from 'react-router-dom'
import { rarityClass } from '../../../lib/access'
import { rupees } from '../../../lib/money'

export function ProductCard({ product, onAdd }) {
  const soldOut = product.stockQuantity < 1
  return (
    <article className={`flex h-full flex-col overflow-hidden rounded-2xl border-2 bg-panel ${rarityClass[product.rarity] || 'border-line'}`}>
      <Link to={`/product/${product.id}`} className="block bg-ink">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="aspect-[4/3] w-full object-cover"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-mute">
          <span>{product.category}</span>
          <span>{product.rarity}</span>
        </div>
        <div>
          <h3 className="text-xl text-fog">
            <Link to={`/product/${product.id}`}>{product.name}</Link>
          </h3>
          <p className="mt-1 text-sm text-mute">{product.brand}</p>
        </div>
        <p className="line-clamp-2 text-sm text-fog/80">{product.description}</p>
        <div className="mt-auto flex items-end justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-lime">{rupees(product.price)}</p>
            <p className="text-xs text-cyan">{product.xpReward} XP</p>
          </div>
          <button
            type="button"
            disabled={soldOut}
            onClick={() => onAdd(product)}
            className="rounded-full bg-lime px-3 py-2 text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:bg-line disabled:text-mute"
          >
            {soldOut ? 'Out' : product.stockQuantity < 5 ? `Add · ${product.stockQuantity} left` : 'Add'}
          </button>
        </div>
      </div>
    </article>
  )
}
