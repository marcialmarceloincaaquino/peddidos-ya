import { MAX_PRODUCT_QUANTITY, roundMoney, type StoreProduct } from '@pedidos-ya/shared';
import { create } from 'zustand';

export interface CartLine {
  product: StoreProduct;
  quantity: number;
}

interface CartMerchant {
  id: string;
  name: string;
  delivery_fee: number;
  latitude: number;
  longitude: number;
}

interface CartState {
  merchant: CartMerchant | null;
  items: CartLine[];
  addItem: (product: StoreProduct, merchant: CartMerchant) => void;
  increment: (productId: string) => void;
  decrement: (productId: string) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  merchant: null,
  items: [],

  addItem: (product, merchant) =>
    set((state) => {
      const sameMerchant = state.merchant?.id === merchant.id;
      const items = sameMerchant ? state.items : [];
      const existing = items.find((line) => line.product.id === product.id);

      if (existing) {
        return {
          merchant,
          items: items.map((line) =>
            line.product.id === product.id
              ? { ...line, quantity: Math.min(line.quantity + 1, MAX_PRODUCT_QUANTITY) }
              : line,
          ),
        };
      }

      return { merchant, items: [...items, { product, quantity: 1 }] };
    }),

  increment: (productId) =>
    set((state) => ({
      items: state.items.map((line) =>
        line.product.id === productId
          ? { ...line, quantity: Math.min(line.quantity + 1, MAX_PRODUCT_QUANTITY) }
          : line,
      ),
    })),

  decrement: (productId) =>
    set((state) => ({
      items: state.items.flatMap((line) => {
        if (line.product.id !== productId) return [line];
        if (line.quantity <= 1) return [];
        return [{ ...line, quantity: line.quantity - 1 }];
      }),
    })),

  remove: (productId) =>
    set((state) => ({
      items: state.items.filter((line) => line.product.id !== productId),
    })),

  clear: () => ({ merchant: null, items: [] }),
}));

export function cartSubtotal(items: readonly CartLine[]): number {
  return roundMoney(
    items.reduce((total, line) => total + line.product.price * line.quantity, 0),
  );
}

export function cartItemCount(items: readonly CartLine[]): number {
  return items.reduce((total, line) => total + line.quantity, 0);
}
