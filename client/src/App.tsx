import { useState } from 'react';
import './App.css';
import ProductList from './components/ProductList';
import Cart from './components/Cart';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import Checkout from './pages/Checkout';
import OrderTracking from './pages/OrderTracking';
import { useCart } from './store';

function Home() {
  const navigate = useNavigate();
  const { lines } = useCart();
  const [showCart, setShowCart] = useState(false);
  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/" style={{ textDecoration: 'none' }}>
          <h1 style={{ margin: 0 }}>Shop</h1>
        </Link>
        <button onClick={() => setShowCart((s) => !s)}>Cart ({lines.length})</button>
      </header>
      {showCart && <Cart onCheckout={() => navigate('/checkout')} />}
      <ProductList />
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/orders/:id" element={<OrderTracking />} />
    </Routes>
  );
}

export default App;
