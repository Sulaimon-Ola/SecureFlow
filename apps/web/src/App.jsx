import { useRef, useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { Admin } from './admin.jsx'
import { Cart, Catalog, Checkout, Confirmation, Product } from './shop.jsx'

export default function App() {
  const [cart, setCart] = useState([])
  const pending = useRef(null)

  function add(product) {
    setCart(current => {
      const limit = Math.min(100, product.stock)
      const existing = current.find(item => item.product.id === product.id)
      return existing ? current.map(item => item === existing
        ? { product, quantity: Math.min(item.quantity + 1, limit) }
        : item
      ) : [...current, { product, quantity: 1 }]
    })
  }

  function attempt(items) {
    const signature = JSON.stringify(items)
    if (pending.current?.signature !== signature) {
      pending.current = { signature, key: crypto.randomUUID() }
    }
    return pending.current.key
  }

  return <>
    <header><nav aria-label="Main navigation">
      <Link className="brand" to="/">SecureFlow</Link>
      <Link to="/cart">Cart ({cart.reduce((sum, item) => sum + item.quantity, 0)})</Link>
      <Link to="/admin">Administration</Link>
    </nav></header>
    <main><Routes>
      <Route path="/" element={<Catalog />} />
      <Route path="/products/:id" element={<Product add={add} />} />
      <Route path="/cart" element={<Cart cart={cart}
        change={(id, quantity) => setCart(current => current.map(item => item.product.id === id ? { ...item, quantity } : item))}
        remove={id => setCart(current => current.filter(item => item.product.id !== id))}
      />} />
      <Route path="/checkout" element={<Checkout cart={cart} attempt={attempt} clear={() => {
        pending.current = null
        setCart([])
      }} />} />
      <Route path="/orders/:id" element={<Confirmation />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<><h1>Page not found</h1><Link to="/">Return to catalogue</Link></>} />
    </Routes></main>
  </>
}
