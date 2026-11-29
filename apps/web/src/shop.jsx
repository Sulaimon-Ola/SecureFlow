import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { money, request } from './api.js'
import { Resource, useResource } from './resources.jsx'

export function Catalog() {
  const result = useResource('/products')
  return <>
    <h1>Product catalogue</h1>
    <Resource result={result}>{products => products.length ? <ul className="grid">
      {products.map(product => <li className="card" key={product.id}>
        <h2><Link to={`/products/${product.id}`}>{product.name}</Link></h2>
        <p>{product.description}</p>
        <strong>{money(product.priceCents)}</strong>
        <p>{product.stock ? `${product.stock} available` : 'Out of stock'}</p>
      </li>)}
    </ul> : <p>The catalogue is empty.</p>}</Resource>
  </>
}

export function Product({ add }) {
  const { id } = useParams()
  const result = useResource(`/products/${id}`)
  const [feedback, setFeedback] = useState('')
  return <Resource result={result}>{product => <article className="card">
    <h1>{product.name}</h1>
    <p>{product.description}</p>
    <p>{money(product.priceCents)} · {product.stock ? `${product.stock} available` : 'Out of stock'}</p>
    <button disabled={!product.stock} onClick={() => {
      add(product)
      setFeedback(`${product.name} added to cart.`)
    }}>Add to cart</button>
    <p role="status">{feedback}</p>
  </article>}</Resource>
}

function Summary({ cart }) {
  return <p><strong>Estimated total {money(cart.reduce((sum, item) => sum + item.product.priceCents * item.quantity, 0))}</strong></p>
}

export function Cart({ cart, change, remove }) {
  return <>
    <h1>Shopping cart</h1>
    {!cart.length ? <p>Your cart is empty. <Link to="/">Browse the catalogue</Link>.</p> : <>
      <ul className="rows">{cart.map(({ product, quantity }) => <li key={product.id} className="card">
        <h2>{product.name}</h2>
        <label>Quantity for {product.name}
          <select value={quantity} onChange={event => change(product.id, Number(event.target.value))}>
            {Array.from({ length: Math.min(100, product.stock) }, (_, index) => index + 1).map(value =>
              <option key={value}>{value}</option>
            )}
          </select>
        </label>
        <button onClick={() => remove(product.id)}>Remove {product.name}</button>
      </li>)}</ul>
      <Summary cart={cart} />
      <Link className="action" to="/checkout">Go to checkout</Link>
    </>}
  </>
}

export function Checkout({ cart, clear, attempt }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)

  async function submit(event) {
    event.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      const items = cart.map(({ product, quantity }) => ({ productId: product.id, quantity }))
      const key = attempt(items)
      const order = await request('/orders', { method: 'POST', body: { items }, key })
      clear()
      navigate(`/orders/${order.id}`)
    } catch (failure) {
      setError(failure.message)
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return <>
    <h1>Checkout</h1>
    {cart.length ? <form onSubmit={submit}>
      <p>Review your items before placing the order. No payment is collected.</p>
      <ul>{cart.map(({ product, quantity }) => <li key={product.id}>{product.name} × {quantity}</li>)}</ul>
      <Summary cart={cart} />
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
    </form> : <p>Your cart is empty. <Link to="/">Browse the catalogue</Link>.</p>}
  </>
}

export function Confirmation() {
  const { id } = useParams()
  const result = useResource(`/orders/${id}`)
  return <>
    <h1>Order confirmation</h1>
    <Resource result={result}>{order => <>
      <p>Order reference <code>{order.id}</code></p>
      <p>Status <strong>{order.status}</strong></p>
      <ul>{order.items.map(item => <li key={item.productId}>{item.name} × {item.quantity} at {money(item.priceCents)}</li>)}</ul>
      <p>Total <strong>{money(order.totalCents)}</strong></p>
      <Link to="/">Continue shopping</Link>
    </>}</Resource>
  </>
}
