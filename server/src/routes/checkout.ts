import { Router } from 'express';
import { broadcastOrderEvent } from './sse';
import type { Request, Response } from 'express';

type CartItem = { product_id: number; quantity: number };

const router = Router();

router.post('/', (req: Request, res: Response) => {
  const db = req.app.locals.db as import('better-sqlite3').Database;
  const { customer, cart }: { customer: any; cart: CartItem[] } = req.body;
  if (!customer || !Array.isArray(cart) || cart.length === 0) {
    return res.status(400).json({ error: 'Invalid checkout payload' });
  }

  const productStmt = db.prepare('SELECT id, price_cents, inventory FROM products WHERE id = ?');
  const updateInventoryStmt = db.prepare('UPDATE products SET inventory = inventory - ? WHERE id = ? AND inventory >= ?');
  const insertOrderStmt = db.prepare(
    `INSERT INTO orders (customer_name, customer_email, address_line1, address_line2, city, state, postal_code, country, total_cents)
     VALUES (@customer_name, @customer_email, @address_line1, @address_line2, @city, @state, @postal_code, @country, @total_cents)`
  );
  const insertOrderItemStmt = db.prepare(
    `INSERT INTO order_items (order_id, product_id, quantity, price_cents) VALUES (?, ?, ?, ?)`
  );
  const insertEventStmt = db.prepare(
    `INSERT INTO order_events (order_id, type, message) VALUES (?, ?, ?)`
  );

  const tx = db.transaction(() => {
    let total = 0;
    for (const item of cart) {
      const prod = productStmt.get(item.product_id) as { id: number; price_cents: number; inventory: number } | undefined;
      if (!prod) throw new Error(`Product ${item.product_id} not found`);
      if (item.quantity <= 0) throw new Error('Invalid quantity');
      const updateResult = updateInventoryStmt.run(item.quantity, item.product_id, item.quantity);
      if (updateResult.changes === 0) throw new Error('Insufficient inventory');
      total += prod.price_cents * item.quantity;
    }

    const result = insertOrderStmt.run({
      customer_name: customer.name,
      customer_email: customer.email,
      address_line1: customer.address_line1,
      address_line2: customer.address_line2 || '',
      city: customer.city,
      state: customer.state,
      postal_code: customer.postal_code,
      country: customer.country || 'US',
      total_cents: total,
    });
    const orderId = Number(result.lastInsertRowid);

    for (const item of cart) {
      const prod = productStmt.get(item.product_id) as { id: number; price_cents: number };
      insertOrderItemStmt.run(orderId, item.product_id, item.quantity, prod.price_cents);
    }

    insertEventStmt.run(orderId, 'created', 'Order placed successfully');
    insertEventStmt.run(orderId, 'processing', 'Order is being prepared for shipment');

    return orderId;
  });

  try {
    const orderId = tx();
    broadcastOrderEvent(orderId, { type: 'created', message: 'Order placed successfully' });
    broadcastOrderEvent(orderId, { type: 'processing', message: 'Order is being prepared for shipment' });
    res.json({ order_id: orderId });
  } catch (e: any) {
    res.status(400).json({ error: e.message || 'Checkout failed' });
  }
});

export default router;
