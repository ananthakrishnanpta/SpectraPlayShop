import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { can, Permission } from '../lib/access'
import { api, readError } from '../services/axios'

const ROLES = ['PLAYER', 'STAFF', 'ADMIN']

export function ClearancePage() {
  const { player, ready, setPlayer } = useAuth()
  const [people, setPeople] = useState([])
  const [error, setError] = useState('')
  const [status, setStatus] = useState('loading')
  const manage = can(player, Permission.USER_MANAGE)

  useEffect(() => {
    if (!player || !can(player, Permission.USER_READ)) return
    api.get('/admin/users')
      .then((response) => {
        setPeople(response.data)
        setStatus('ready')
      })
      .catch((err) => {
        setError(readError(err))
        setStatus('error')
      })
  }, [player])

  if (!ready) return <p className="text-mute">Checking clearance…</p>
  if (!player) return <Navigate to="/login" state={{ from: '/clearance' }} replace />
  if (!can(player, Permission.USER_READ)) return <Navigate to="/forbidden" replace />

  async function save(person, roles, enabled) {
    setError('')
    try {
      const { data } = await api.put(`/admin/users/${person.id}`, { roles, enabled })
      setPeople((current) => current.map((item) => item.id === data.id ? data : item))
      if (data.id === player.id) {
        const synced = await api.post('/player/sync')
        setPlayer(synced.data)
      }
    } catch (err) {
      setError(readError(err))
    }
  }

  return (
    <div>
      <h1 className="text-3xl">Clearance</h1>
      <p className="mt-2 max-w-2xl text-sm text-mute">
        Roles are bundles of permissions. Staff can read this directory. Only an admin can change it, and the last admin cannot be removed.
      </p>
      {status === 'loading' && <p className="mt-6 text-mute">Loading the directory…</p>}
      {error && <p className="mt-4 text-sm text-rose">{error}</p>}
      <div className="mt-6 space-y-3">
        {people.map((person) => (
          <article key={person.id} className="rounded-2xl border border-line bg-panel p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl">{person.username}</h2>
              <p className="text-sm text-mute">{person.title} · {person.xp} XP</p>
            </div>
            <p className="text-sm text-mute">{person.email}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              {ROLES.map((role) => (
                <label key={role} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!manage}
                    checked={person.roles.includes(role)}
                    onChange={(event) => {
                      const roles = event.target.checked
                        ? [...person.roles, role]
                        : person.roles.filter((item) => item !== role)
                      if (roles.length === 0) return
                      save(person, roles, person.enabled)
                    }}
                  />
                  {role}
                </label>
              ))}
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  disabled={!manage}
                  checked={person.enabled}
                  onChange={(event) => save(person, person.roles, event.target.checked)}
                />
                Enabled
              </label>
            </div>
            <p className="mt-3 text-xs text-mute">{person.permissions.join(' · ')}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
