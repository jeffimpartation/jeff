import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001/api';

export interface Product {
  id: number;
  name: string;
  description: string;
  price_cents: number;
  image_url: string;
  inventory: number;
}

export async function fetchProducts(): Promise<Product[]> {
  const { data } = await axios.get(`${API_BASE}/products`);
  return data;
}

export async function checkout(payload: any): Promise<{ order_id: number }> {
  const { data } = await axios.post(`${API_BASE}/checkout`, payload);
  return data;
}

export async function fetchOrder(id: number) {
  const { data } = await axios.get(`${API_BASE}/orders/${id}`);
  return data;
}

export function subscribeToOrder(id: number, onEvent: (e: any) => void): () => void {
  const url = `${API_BASE.replace('/api', '')}/api/sse/orders/${id}`;
  const ev = new EventSource(url);
  ev.onmessage = (event) => {
    try { onEvent(JSON.parse(event.data)); } catch {}
  };
  return () => ev.close();
}

export function formatPrice(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}
