import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

export default function createDatabase() {
  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, 'ecommerce.sqlite');
  const db = new Database(dbPath);

  // Schema
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      inventory INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      address_line1 TEXT NOT NULL,
      address_line2 TEXT,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      country TEXT NOT NULL,
      total_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'processing', -- processing | shipped | delivered | cancelled
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL,
      price_cents INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      type TEXT NOT NULL, -- created | processing | shipped | out_for_delivery | delivered | cancelled
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Seed products if empty
  const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number };
  if (productCount.count === 0) {
    const seedProducts = db.prepare(
      `INSERT INTO products (name, description, price_cents, image_url, inventory)
       VALUES (@name, @description, @price_cents, @image_url, @inventory)`
    );
    const sample = [
      {
        name: 'Wireless Headphones',
        description: 'Noise-cancelling over-ear headphones with 30h battery.',
        price_cents: 12999,
        image_url: 'https://images.unsplash.com/photo-1518444065433-7db38e43e39c?q=80&w=1200&auto=format&fit=crop',
        inventory: 25,
      },
      {
        name: 'Smartwatch',
        description: 'Fitness tracking, heart rate, GPS, and notifications.',
        price_cents: 19999,
        image_url: 'https://images.unsplash.com/photo-1511385348-a52b4a160dc2?q=80&w=1200&auto=format&fit=crop',
        inventory: 30,
      },
      {
        name: 'Bluetooth Speaker',
        description: 'Portable waterproof speaker with deep bass.',
        price_cents: 8999,
        image_url: 'https://images.unsplash.com/photo-1511593358241-7eea1f3c84e5?q=80&w=1200&auto=format&fit=crop',
        inventory: 40,
      },
      {
        name: 'Drone',
        description: '4K camera drone with 30 min flight time.',
        price_cents: 49999,
        image_url: 'https://images.unsplash.com/photo-1583209814683-c023dd293cc6?q=80&w=1200&auto=format&fit=crop',
        inventory: 10,
      },
    ];
    const tx = db.transaction((rows) => {
      for (const row of rows) seedProducts.run(row);
    });
    tx(sample);
  }

  return db;
}
