import { useEffect, useState } from 'react';
import { fetchProducts, type Product, formatPrice } from '../api';
import { useCart } from '../store';

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { add } = useCart();

  useEffect(() => {
    fetchProducts().then((p) => setProducts(p)).finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading products...</p>;

  return (
    <div className="grid" style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
      {products.map((p) => (
        <div key={p.id} style={{ border: '1px solid #eee', borderRadius: 8, padding: 16, background: 'white' }}>
          <img src={p.image_url} alt={p.name} style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 6 }} />
          <h3 style={{ margin: '12px 0 4px' }}>{p.name}</h3>
          <p style={{ color: '#666', minHeight: 48 }}>{p.description}</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>{formatPrice(p.price_cents)}</strong>
            <button onClick={() => add(p)}>Add to cart</button>
          </div>
        </div>
      ))}
    </div>
  );
}
