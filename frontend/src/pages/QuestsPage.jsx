import { Navigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'

export function QuestsPage() {
  const { player, ready } = useAuth()
  if (!ready) return <p className="text-mute">Checking clearance…</p>
  if (!player) return <Navigate to="/login" state={{ from: '/quests' }} replace />

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.18em] text-cyan">{player.title} · level {player.level}</p>
      <h1 className="mt-2 text-4xl">{player.username}</h1>
      <p className="mt-2 text-mute">{player.xp} XP · {player.coins} shards · {player.roles.join(', ')}</p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-panel-2">
        <div className="h-full bg-lime" style={{ width: `${(player.xpIntoLevel / player.xpPerLevel) * 100}%` }} />
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {player.quests.map((quest) => (
          <article key={quest.code} className={`rounded-2xl border p-4 ${quest.completed ? 'border-lime/50 bg-panel' : 'border-line bg-panel'}`}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl">{quest.title}</h2>
              <span className="text-xs uppercase tracking-[0.14em] text-mute">{quest.completed ? 'Cleared' : `${quest.progress}/${quest.goal}`}</span>
            </div>
            <p className="mt-2 text-sm text-mute">{quest.detail}</p>
            <p className="mt-3 text-sm text-cyan">{quest.xp} XP{quest.coins ? ` · ${quest.coins} shards` : ''}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
