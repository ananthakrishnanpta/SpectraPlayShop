export const controlClass = 'w-full rounded-xl border border-line bg-ink px-3 py-2.5 text-fog outline-none focus:border-lime'

export function Field({ label, children }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block text-mute">{label}</span>
      {children}
    </label>
  )
}
