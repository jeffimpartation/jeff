import express from 'express';
import cors from 'cors';
import { Database } from 'better-sqlite3';
import createDatabase from './lib/db';
import productsRouter from './routes/products';
import checkoutRouter from './routes/checkout';
import ordersRouter from './routes/orders';
import sseRouter from './routes/sse';
import { startOrderProcessor } from './lib/processor';

const app = express();
app.use(cors());
app.use(express.json());

// Attach DB to app locals
const db: Database = createDatabase();
app.locals.db = db;
startOrderProcessor(db);

app.use('/api/products', productsRouter);
app.use('/api/checkout', checkoutRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/sse', sseRouter);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
