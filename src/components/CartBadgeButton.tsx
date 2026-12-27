import { useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { getCartCount, openCartDrawer, readCart, subscribeCart } from '../lib/cartStore';

export default function CartBadgeButton() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(getCartCount(readCart()));
    return subscribeCart((items) => setCount(getCartCount(items)));
  }, []);

  return (
    <button
      type="button"
      onClick={openCartDrawer}
      aria-label="Abrir carrito de regalos"
      className="relative inline-flex items-center gap-2 rounded-full border border-kokoro-soft bg-white/90 px-3.5 py-2 text-sm font-medium text-kokoro-wine shadow-sm transition hover:bg-kokoro-surface cursor-pointer"
    >
      <ShoppingBag className="h-4 w-4" />
      <span className="hidden sm:inline">Carrito</span>
      <span
        className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold text-white"
        style={{ backgroundColor: 'var(--kokoro-primary)' }}
      >
        {count}
      </span>
    </button>
  );
}
