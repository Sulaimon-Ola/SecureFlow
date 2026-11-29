import { useState } from 'react'
import { money, request } from './api.js'
import { Resource, useResource } from './resources.jsx'

const empty = { name: '', description: '', priceCents: '', stock: '' }

export function Admin() {
  const [token, setToken] = useState('')
  const [draft, setDraft] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const result = useResource('/products', revision)

  function reset() {
    setEditing(null)
    setDraft(empty)
  }

  async function mutate(path, options, message) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await request(path, { ...options, token })
      reset()
      setRevision(value => value + 1)
      setNotice(message)
    } catch (failure) {
      setError(failure.message)
      if (failure.code === 'STALE_PRODUCT') {
        reset()
        setRevision(value => value + 1)
      }
    } finally {
      setBusy(false)
    }
  }

  function save(event) {
    event.preventDefault()
    const body = { ...draft, priceCents: Number(draft.priceCents), stock: Number(draft.stock) }
    return editing
      ? mutate(`/products/${editing}`, { method: 'PUT', body }, 'Product updated.')
      : mutate('/products', { method: 'POST', body }, 'Product created.')
  }

  const field = name => ({
    value: draft[name],
    onChange: event => setDraft({ ...draft, [name]: event.target.value })
  })

  return <>
    <h1>Product administration</h1>
    <label>Administrator token
      <input type="password" autoComplete="off" value={token} onChange={event => setToken(event.target.value)} />
    </label>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <form className="card" onSubmit={save}>
      <h2>{editing ? 'Edit product' : 'Create product'}</h2>
      <label>Name <input required maxLength="100" {...field('name')} /></label>
      <label>Description <textarea required maxLength="1000" {...field('description')} /></label>
      <label>Price in euro cents <input type="number" required min="1" max="10000000" {...field('priceCents')} /></label>
      <label>Stock <input type="number" required min="0" max="1000000" {...field('stock')} /></label>
      <div className="actions">
        <button disabled={busy || !token}>Save product</button>
        {editing && <button type="button" onClick={reset} disabled={busy}>Cancel edit</button>}
      </div>
    </form>
    <Resource result={result}>{products => <ul className="rows">{products.map(product => <li className="card" key={product.id}>
      <h2>{product.name}</h2>
      <p>{money(product.priceCents)} · {product.stock} in stock</p>
      <div className="actions">
        <button disabled={busy} onClick={() => {
          setEditing(product.id)
          const { name, description, priceCents, stock, revision } = product
          setDraft({ name, description, priceCents, stock, revision })
        }}>Edit {product.name}</button>
        <button disabled={busy || !token} onClick={() => {
          if (window.confirm(`Archive ${product.name}?`)) {
            void mutate(`/products/${product.id}`, { method: 'DELETE' }, 'Product archived.')
          }
        }}>Archive {product.name}</button>
      </div>
    </li>)}</ul>}</Resource>
  </>
}
