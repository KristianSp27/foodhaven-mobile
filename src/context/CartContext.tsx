import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CartItem, Food } from '../types';
import { useAuth } from './AuthContext';

type CartContextValue = {
  items: CartItem[];
  totalPrice: number;
  totalCount: number;
  addToCart: (food: Food, quantity?: number) => void;
  changeQuantity: (foodId: string, quantity: number) => void;
  removeFromCart: (foodId: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const key = user ? `cart:${user.uid}` : null;
  const [items, setItems] = useState<CartItem[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  // Load this user's cart (the cart is a per-device convenience, not server data).
  useEffect(() => {
    let cancelled = false;
    setItems([]);
    setLoadedKey(null);
    if (!key) return;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!cancelled && raw) setItems(JSON.parse(raw));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadedKey(key);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  useEffect(() => {
    if (key && loadedKey === key) AsyncStorage.setItem(key, JSON.stringify(items)).catch(() => {});
  }, [items, key, loadedKey]);

  const addToCart = useCallback((food: Food, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.food.id === food.id);
      if (existing) {
        return prev.map((i) => (i.food.id === food.id ? { ...i, quantity: Math.min(99, i.quantity + quantity) } : i));
      }
      return [...prev, { food: { id: food.id, name: food.name, price: food.price, imageUrl: food.imageUrl.startsWith('data:') ? '' : food.imageUrl }, quantity }];
    });
  }, []);

  const changeQuantity = useCallback((foodId: string, quantity: number) => {
    setItems((prev) => prev.map((i) => (i.food.id === foodId ? { ...i, quantity: Math.max(1, Math.min(99, quantity)) } : i)));
  }, []);

  const removeFromCart = useCallback((foodId: string) => {
    setItems((prev) => prev.filter((i) => i.food.id !== foodId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      totalPrice: items.reduce((s, i) => s + i.food.price * i.quantity, 0),
      totalCount: items.reduce((s, i) => s + i.quantity, 0),
      addToCart,
      changeQuantity,
      removeFromCart,
      clearCart,
    }),
    [items, addToCart, changeQuantity, removeFromCart, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
