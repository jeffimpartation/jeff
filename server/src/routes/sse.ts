import { Router } from 'express';
import type { Request, Response } from 'express';

const clients = new Map<number, Set<Response>>();

function sendEvent(res: Response, event: any) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

function registerClient(orderId: number, res: Response) {
  if (!clients.has(orderId)) clients.set(orderId, new Set());
  clients.get(orderId)!.add(res);
  res.on('close', () => {
    clients.get(orderId)!.delete(res);
  });
}

export function broadcastOrderEvent(orderId: number, event: any) {
  const set = clients.get(orderId);
  if (!set) return;
  for (const res of set) sendEvent(res, event);
}

const router = Router();

router.get('/orders/:id', (req: Request, res: Response) => {
  const orderId = Number(req.params.id);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  registerClient(orderId, res);
  sendEvent(res, { type: 'connected' });
});

export default router;
