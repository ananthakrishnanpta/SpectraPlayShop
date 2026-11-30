import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Field, controlClass } from '../components/Field'
import { useAuth } from '../features/auth/AuthContext'
import { useProducts } from '../features/products/hooks/useProduct'
import { can, Permission } from '../lib/access'
import { rupees } from '../lib/money'
import { readError } from '../services/axios'
import { createProduct, deleteProduct, updateProduct, updateProductProfile, uploadProductImage } from '../services/productService'

const empty = {
  name: '',
  description: '',
  price: '',
  stockQuantity: '',
  category: 'Audio',
  brand: 'Spectra',
  rarity: 'COMMON',
  xpReward: 20,
}

export function ArmoryPage() {
  const { player, ready } = useAuth()
  const { products, status, error, reload } = useProducts()
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [file, setFile] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  if (!ready) return <p className="text-mute">Checking clearance…</p>
  if (!player) return <Navigate to="/login" state={{ from: '/armory' }} replace />
  if (!can(player, Permission.PRODUCT_WRITE)) return <Navigate to="/forbidden" replace />

  function set(key) {
    return (event) => setForm({ ...form, [key]: event.target.value })
  }

  function edit(product) {
    setEditing(product.id)
    setForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      stockQuantity: product.stockQuantity,
      category: product.category,
      brand: product.brand,
      rarity: product.rarity,
      xpReward: product.xpReward,
    })
    setFile(null)
    setMessage('')
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const core = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      stockQuantity: Number(form.stockQuantity),
    }
    const profile = {
      category: form.category,
      brand: form.brand,
      rarity: form.rarity,
      xpReward: Number(form.xpReward),
    }
    try {
      const saved = editing
        ? await updateProduct(editing, core)
        : await createProduct(core)
      await updateProductProfile(saved.id, profile)
      if (file) await uploadProductImage(saved.id, file)
      setForm(empty)
      setEditing(null)
      setFile(null)
      setMessage(editing ? 'Piece updated.' : 'Piece added to the floor.')
      reload()
    } catch (err) {
      setMessage(readError(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove(product) {
    if (!can(player, Permission.PRODUCT_DELETE)) return
    if (!window.confirm(`Remove ${product.name} from the floor?`)) return
    try {
      await deleteProduct(product.id)
      reload()
    } catch (err) {
      setMessage(readError(err))
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <form onSubmit={save} className="space-y-3 rounded-3xl border border-line bg-panel p-5">
        <h1 className="text-3xl">{editing ? 'Edit piece' : 'Add a piece'}</h1>
        <p className="text-sm text-mute">Name, price, and stock use the original product API. Category, rarity, and the image are separate calls.</p>
        <Field label="Name"><input className={controlClass} value={form.name} onChange={set('name')} required /></Field>
        <Field label="Description"><textarea className={controlClass} rows={3} value={form.description} onChange={set('description')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price"><input className={controlClass} type="number" min="1" step="0.01" value={form.price} onChange={set('price')} required /></Field>
          <Field label="Stock"><input className={controlClass} type="number" min="0" value={form.stockQuantity} onChange={set('stockQuantity')} required /></Field>
          <Field label="Category"><input className={controlClass} value={form.category} onChange={set('category')} required /></Field>
          <Field label="Brand"><input className={controlClass} value={form.brand} onChange={set('brand')} required /></Field>
          <Field label="Rarity">
            <select className={controlClass} value={form.rarity} onChange={set('rarity')}>
              {['COMMON', 'RARE', 'EPIC', 'LEGENDARY'].map((rarity) => <option key={rarity}>{rarity}</option>)}
            </select>
          </Field>
          <Field label="XP"><input className={controlClass} type="number" min="0" value={form.xpReward} onChange={set('xpReward')} required /></Field>
        </div>
        <Field label="Image">
          <input className="text-sm" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] || null)} />
        </Field>
        {message && <p className="text-sm">{message}</p>}
        <button type="submit" disabled={busy} className="rounded-full bg-lime px-4 py-2 font-semibold text-ink">
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Add to the floor'}
        </button>
        {editing && (
          <button type="button" className="ml-3 text-sm text-mute" onClick={() => { setEditing(null); setForm(empty) }}>
            Cancel edit
          </button>
        )}
      </form>
      <div>
        {status === 'error' && <p>{error}</p>}
        <div className="space-y-2">
          {products.map((product) => (
            <div key={product.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-ink/40 px-3 py-2">
              <div>
                <p>{product.name}</p>
                <p className="text-xs text-mute">{product.rarity} · {rupees(product.price)} · {product.stockQuantity} left</p>
              </div>
              <div className="flex gap-2 text-sm">
                <button type="button" className="text-cyan" onClick={() => edit(product)}>Edit</button>
                {can(player, Permission.PRODUCT_DELETE) && (
                  <button type="button" className="text-rose" onClick={() => remove(product)}>Delete</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
