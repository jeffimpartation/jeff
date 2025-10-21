import { useState } from 'react';
import { checkout } from '../api';
import { useCart } from '../store';
import { useNavigate } from 'react-router-dom';

export default function Checkout() {
  const { lines, clear } = useCart();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [customer, setCustomer] = useState({
    name: '',
    email: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'US',
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const cart = lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity }));
      const { order_id } = await checkout({ customer, cart });
      clear();
      navigate(`/orders/${order_id}`);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Checkout failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: 12, maxWidth: 520 }}>
      <h2>Checkout</h2>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {Object.keys(customer).map((key) => (
        <input
          key={key}
          required={key !== 'address_line2'}
          placeholder={key.replace('_', ' ')}
          value={(customer as any)[key]}
          onChange={(e) => setCustomer((c) => ({ ...c, [key]: e.target.value }))}
        />
      ))}
      <button disabled={loading} type="submit">
        {loading ? 'Placing order...' : 'Place order'}
      </button>
    </form>
  );
}
