import { Router } from 'express';
import { broadcastOrderEvent } from './sse';
import type { Request, Response } from 'express';

const router = Router();

router.get('/:id', (req: Request, res: Response) => {
  const db = req.app.locals.db as import('better-sqlite3').Database;
  const id = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const items = db.prepare(
    `SELECT oi.product_id, p.name, oi.quantity, oi.price_cents
     FROM order_items oi JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?`
  ).all(id);
  const events = db.prepare('SELECT type, message, created_at FROM order_events WHERE order_id = ? ORDER BY id ASC').all(id);
  res.json({ order, items, events });
});

router.post('/:id/advance', (req: Request, res: Response) => {
  // Dev/testing endpoint to simulate order progressing
  const db = req.app.locals.db as import('better-sqlite3').Database;
  const id = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const nextMap: Record<string, { type: string; message: string } | null> = {
    processing: { type: 'shipped', message: 'Order shipped with carrier' },
    shipped: { type: 'out_for_delivery', message: 'Order is out for delivery' },
    out_for_delivery: { type: 'delivered', message: 'Order delivered' },
    delivered: null,
    cancelled: null,
  };

  const next = nextMap[order.status as string];
  if (!next) return res.status(400).json({ error: 'Order cannot be advanced further' });

  const updateStatus = db.prepare('UPDATE orders SET status = ? WHERE id = ?');
  const insertEvent = db.prepare('INSERT INTO order_events (order_id, type, message) VALUES (?, ?, ?)');

  const tx = db.transaction(() => {
    updateStatus.run(next.type, id);
    insertEvent.run(id, next.type, next.message);
  });

  tx();
  broadcastOrderEvent(id, { type: next.type, message: next.message });
  res.json({ ok: true });
});

export default router;
