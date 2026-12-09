import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);

function load(key) {
  try { return JSON.parse(localStorage.getItem(key)) ?? []; } catch { return []; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

// keep only what the cart and wishlist screens need, so they work without another request
const snapshot = (w) => ({
  wigId: w.id, name: w.name, priceUsd: Number(w.priceUsd), image: w.coverImageUrl,
  lengthInches: w.lengthInches, hairType: w.hairType, stock: w.stockQuantity,
});

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => load('cart'));
  const [wishlist, setWishlist] = useState(() => load('wishlist'));

  useEffect(() => save('cart', items), [items]);
  useEffect(() => save('wishlist', wishlist), [wishlist]);

  function add(wig) {
    setItems((list) => {
      const found = list.find((i) => i.wigId === wig.id);
      if (!found) return [...list, { ...snapshot(wig), quantity: 1 }];
      return list.map((i) => i.wigId === wig.id
        ? { ...i, quantity: Math.min(i.quantity + 1, wig.stockQuantity || i.quantity + 1) } : i);
    });
  }
  const setQuantity = (wigId, q) =>
    setItems((list) => list.map((i) => i.wigId === wigId
      ? { ...i, quantity: Math.max(1, Math.min(q, i.stock || q)) } : i));
  const remove = (wigId) => setItems((list) => list.filter((i) => i.wigId !== wigId));
  const removeMany = (ids) => setItems((list) => list.filter((i) => !ids.includes(i.wigId)));

  const inWishlist = (id) => wishlist.some((w) => w.wigId === id);
  const toggleWish = (wig) =>
    setWishlist((list) => list.some((w) => w.wigId === wig.id)
      ? list.filter((w) => w.wigId !== wig.id) : [...list, snapshot(wig)]);

  const count = items.reduce((n, i) => n + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, count, add, setQuantity, remove, removeMany,
                                   wishlist, inWishlist, toggleWish }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);