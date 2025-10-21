import type { Database } from 'better-sqlite3';
import { broadcastOrderEvent } from '../routes/sse';

const nextMap: Record<string, { type: string; message: string } | null> = {
  processing: { type: 'shipped', message: 'Order shipped with carrier' },
  shipped: { type: 'out_for_delivery', message: 'Order is out for delivery' },
  out_for_delivery: { type: 'delivered', message: 'Order delivered' },
  delivered: null,
  cancelled: null,
};

export function startOrderProcessor(db: Database) {
  // Advance eligible orders every 10 seconds
  setInterval(() => {
    try {
      const candidates = db
        .prepare(
          `SELECT id, status FROM orders WHERE status IN ('processing','shipped','out_for_delivery') ORDER BY created_at ASC LIMIT 10`
        )
        .all() as Array<{ id: number; status: string }>;

      const updateStatus = db.prepare('UPDATE orders SET status = ? WHERE id = ?');
      const insertEvent = db.prepare('INSERT INTO order_events (order_id, type, message) VALUES (?, ?, ?)');

      const nowIso = new Date().toISOString();

      for (const o of candidates) {
        const next = nextMap[o.status];
        if (!next) continue;
        const lastEvent = db
          .prepare('SELECT created_at FROM order_events WHERE order_id = ? ORDER BY id DESC LIMIT 1')
          .get(o.id) as { created_at: string } | undefined;
        const lastAt = lastEvent ? new Date(lastEvent.created_at).getTime() : 0;
        const shouldAdvance = Date.now() - lastAt > 10_000; // 10s between steps
        if (!shouldAdvance) continue;

        const tx = db.transaction(() => {
          updateStatus.run(next.type, o.id);
          insertEvent.run(o.id, next.type, next.message);
        });
        tx();
        broadcastOrderEvent(o.id, { type: next.type, message: next.message, at: nowIso });
      }
    } catch (e) {
      // swallow errors to keep processor alive
    }
  }, 10_000);
}
