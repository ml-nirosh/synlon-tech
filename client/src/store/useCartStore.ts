"use client";

// Global shopping cart state persisted to localStorage.
// Also controls opening/closing the slide-over CartDrawer (drawerOpen is excluded from localStorage).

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
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number, openDrawerAfter?: boolean) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      drawerOpen: false,

      openDrawer: () => set({ drawerOpen: true }),
      closeDrawer: () => set({ drawerOpen: false }),

      addItem: (incoming, qty = 1, openDrawerAfter = true) =>
        set((state) => {
          const existing = state.items.find((i) => i.productId === incoming.productId);
          const nextItems = existing
            ? state.items.map((i) =>
                i.productId === incoming.productId
                  ? {
                      ...i,
                      stock: incoming.stock,
                      priceCents: incoming.priceCents,
                      quantity: Math.min(incoming.stock, i.quantity + qty),
                    }
                  : i
              )
            : [
                ...state.items,
                { ...incoming, quantity: Math.max(1, Math.min(incoming.stock, qty)) },
              ];
          return {
            items: nextItems,
            drawerOpen: openDrawerAfter ? true : state.drawerOpen,
          };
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

      clearCart: () => set({ items: [], drawerOpen: false }),
    }),
    {
      name: "synlon-tech-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
    }
  )
);