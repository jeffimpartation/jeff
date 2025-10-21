import { useMemo } from 'react';
import { formatPrice } from '../api';
import { useCart } from '../store';

export default function Cart({ onCheckout }: { onCheckout: () => void }) {
  const { lines, remove, setQuantity } = useCart();
  const total = useMemo(() => lines.reduce((sum, l) => sum + l.product.price_cents * l.quantity, 0), [lines]);

  if (lines.length === 0) return <p>Your cart is empty.</p>;

  return (
    <div>
      {lines.map((l) => (
        <div key={l.product.id} style={{ display: 'grid', gridTemplateColumns: '64px 1fr auto', gap: 12, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #eee' }}>
          <img src={l.product.image_url} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6 }} />
          <div>
            <div style={{ fontWeight: 600 }}>{l.product.name}</div>
            <div style={{ color: '#666' }}>{formatPrice(l.product.price_cents)}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="number" min={1} value={l.quantity} onChange={(e) => setQuantity(l.product.id, Number(e.target.value))} style={{ width: 64 }} />
            <button onClick={() => remove(l.product.id)}>Remove</button>
          </div>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
        <strong>Total: {formatPrice(total)}</strong>
        <button onClick={onCheckout}>Checkout</button>
      </div>
    </div>
  );
}
