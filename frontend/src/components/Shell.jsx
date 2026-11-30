import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { useCart } from '../features/cart/CartContext'
import { can, Permission } from '../lib/access'

const links = [
  { to: '/', label: 'Floor', end: true },
  { to: '/loadout', label: 'Loadout' },
  { to: '/quests', label: 'Quests' },
  { to: '/orders', label: 'Drops' },
]

function itemClass({ isActive }) {
  return `rounded-full px-3 py-1.5 text-sm ${isActive ? 'bg-lime text-ink' : 'text-fog hover:bg-panel-2'}`
}

export function Shell() {
  const { player, ready, logout } = useAuth()
  const { count, notice } = useCart()
  const xpWidth = player ? Math.min(100, (player.xpIntoLevel / player.xpPerLevel) * 100) : 0

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-ink/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <NavLink to="/" className="font-display text-lg tracking-tight text-lime">
            SpectraShop
          </NavLink>
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={itemClass}>
                {link.label}
              </NavLink>
            ))}
            {can(player, Permission.PRODUCT_WRITE) && (
              <NavLink to="/armory" className={itemClass}>Armory</NavLink>
            )}
            {can(player, Permission.USER_READ) && (
              <NavLink to="/clearance" className={itemClass}>Clearance</NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {player && (
              <div className="hidden items-center gap-3 md:flex">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-mute">{player.title}</p>
                  <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-panel-2">
                    <div className="h-full bg-lime" style={{ width: `${xpWidth}%` }} />
                  </div>
                </div>
                <div className="text-right text-xs leading-tight">
                  <p className="uppercase tracking-[0.12em]">{player.roles[0]}</p>
                  <p className="text-mute">{player.coins} shards</p>
                </div>
              </div>
            )}
            <NavLink to="/loadout" className="rounded-full border border-line px-3 py-1.5 text-sm">
              {count} in loadout
            </NavLink>
            {ready && (player ? (
              <button type="button" onClick={logout} className="text-sm text-mute hover:text-fog">
                Sign out
              </button>
            ) : (
              <NavLink to="/login" className="rounded-full bg-lime px-3 py-1.5 text-sm font-semibold text-ink">
                Sign in
              </NavLink>
            ))}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 pb-24">
        <Outlet />
      </main>
      {notice && (
        <div className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-full bg-lime px-4 py-2 text-sm font-semibold text-ink md:bottom-6">
          {notice}
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-ink/95 md:hidden">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} className="flex-1 py-3 text-center text-xs text-mute aria-[current=page]:text-lime">
            {link.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
