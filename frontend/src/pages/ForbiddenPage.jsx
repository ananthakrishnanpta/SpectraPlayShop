import { Link } from 'react-router-dom'

export function ForbiddenPage() {
  return (
    <div className="max-w-lg">
      <p className="text-xs uppercase tracking-[0.18em] text-rose">403</p>
      <h1 className="mt-2 text-4xl">Your clearance does not cover this room.</h1>
      <p className="mt-3 text-mute">The API checks permissions on the server. Hiding the link is only a convenience.</p>
      <Link to="/" className="mt-5 inline-block text-lime">Back to the floor</Link>
    </div>
  )
}
