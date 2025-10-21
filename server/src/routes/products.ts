import { Router } from 'express';
import type { Request, Response } from 'express';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const db = req.app.locals.db as import('better-sqlite3').Database;
  const rows = db.prepare(
    'SELECT id, name, description, price_cents, image_url, inventory FROM products ORDER BY id DESC'
  ).all();
  res.json(rows);
});

export default router;
