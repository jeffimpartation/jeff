import { createContext, useContext, useState } from 'react';
import type { Product } from './api';

export type CartLine = { product: Product; quantity: number };

export type CartContextValue = {
  lines: CartLine[];
  add: (product: Product) => void;
  remove: (productId: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);

  function add(product: Product) {
    setLines((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        return prev.map((l) => (l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function remove(productId: number) {
    setLines((prev) => prev.filter((l) => l.product.id !== productId));
  }

  function setQuantity(productId: number, quantity: number) {
    setLines((prev) =>
      prev.map((l) => (l.product.id === productId ? { ...l, quantity: Math.max(1, quantity) } : l))
    );
  }

  function clear() {
    setLines([]);
  }

  return (
    <CartContext.Provider value={{ lines, add, remove, setQuantity, clear }}>{children}</CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
