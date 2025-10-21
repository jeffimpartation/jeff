import { useEffect, useMemo, useState } from 'react';
import { fetchOrder, formatPrice, subscribeToOrder } from '../api';
import { useParams } from 'react-router-dom';

export default function OrderTracking() {
  const params = useParams();
  const orderId = Number(params.id);
  const [order, setOrder] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    fetchOrder(orderId).then((data) => {
      setOrder(data);
      setEvents(data.events);
    });
    const unsubscribe = subscribeToOrder(orderId, (e) => {
      if (e?.type && e?.message) {
        setEvents((prev) => [...prev, { type: e.type, message: e.message, created_at: new Date().toISOString() }]);
      }
    });
    return unsubscribe;
  }, [orderId]);

  const total = useMemo(() => order?.order?.total_cents ?? 0, [order]);

  if (!order) return <p>Loading order...</p>;

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <h2>Order #{orderId}</h2>
      <div>
        <div style={{ marginBottom: 8 }}>
          <strong>Status:</strong> {order.order.status}
        </div>
        <div>
          <strong>Total:</strong> {formatPrice(total)}
        </div>
      </div>

      <div>
        <h3>Items</h3>
        <ul>
          {order.items.map((it: any) => (
            <li key={it.product_id}>
              {it.name} x {it.quantity} — {formatPrice(it.price_cents * it.quantity)}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3>Timeline</h3>
        <ul>
          {events.map((ev, idx) => (
            <li key={idx}>
              <strong>{ev.type}</strong>: {ev.message} <span style={{ color: '#666' }}>({new Date(ev.created_at).toLocaleString()})</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
