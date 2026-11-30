import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div>
      <h1 className="text-4xl">That aisle is empty.</h1>
      <Link to="/" className="mt-4 inline-block text-lime">Back to the floor</Link>
    </div>
  )
}
