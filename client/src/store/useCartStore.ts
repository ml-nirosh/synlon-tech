"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  image: string;
  stock: number;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],

      addItem: (incoming, qty = 1) =>
        set((state) => {
          const existing = state.items.find((i) => i.productId === incoming.productId);
          if (existing) {
            const nextQty = Math.min(incoming.stock, existing.quantity + qty);
            return {
              items: state.items.map((i) =>
                i.productId === incoming.productId
                  ? { ...i, stock: incoming.stock, priceCents: incoming.priceCents, quantity: nextQty }
                  : i
              ),
            };
          }
          const safeQty = Math.max(1, Math.min(incoming.stock, qty));
          return { items: [...state.items, { ...incoming, quantity: safeQty }] };
        }),

      updateQuantity: (productId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((i) => i.productId !== productId) };
          }
          return {
            items: state.items.map((i) =>
              i.productId === productId
                ? { ...i, quantity: Math.min(i.stock, quantity) }
                : i
            ),
          };
        }),

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "synlon-tech-cart",
      storage: createJSONStorage(() => localStorage),
    }
  )
);