import { useState } from 'react';
import { clearAuth, getStoredUser } from './api/client';
import LoanCartModal from './components/LoanCartModal';
import Navbar, { type NavTab } from './components/Navbar';
import AdminDashboard from './pages/AdminDashboard';
import AuthPage from './pages/AuthPage';
import CatalogPage from './pages/CatalogPage';
import MyLoansPage from './pages/MyLoansPage';
import type { CartItem, Item, User } from './types';
import { showToast } from './utils/alert';

export default function App() {
  const [user, setUser] = useState<User | null>(() => getStoredUser());
  const [activeTab, setActiveTab] = useState<NavTab>(() =>
    getStoredUser()?.role === 'admin' ? 'admin' : 'catalog'
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);

  function handleLogout() {
    clearAuth();
    setUser(null);
    setCart([]);
    setActiveTab('catalog');
    showToast('Anda telah keluar dari akun.', 'info');
  }

  function handleAddToCart(item: Item) {
    setCart((prev) => {
      const existing = prev.find((entry) => entry.item.item_id === item.item_id);
      if (existing) {
        if (existing.quantity >= item.available_stock) return prev;
        return prev.map((entry) =>
          entry.item.item_id === item.item_id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
    showToast(`${item.item_name} ditambahkan ke keranjang.`);
  }

  function handleUpdateQty(itemId: number, delta: number) {
    setCart((prev) =>
      prev.map((entry) => {
        if (entry.item.item_id !== itemId) return entry;
        const nextQty = Math.max(1, Math.min(entry.item.available_stock, entry.quantity + delta));
        return { ...entry, quantity: nextQty };
      })
    );
  }

  function handleRemoveFromCart(itemId: number) {
    setCart((prev) => prev.filter((entry) => entry.item.item_id !== itemId));
  }

  function triggerRefresh() {
    setRefreshSignal((prev) => prev + 1);
  }

  if (!user) {
    return (
      <AuthPage
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setActiveTab(loggedInUser.role === 'admin' ? 'admin' : 'catalog');
        }}
      />
    );
  }

  const totalCartUnits = cart.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar
        user={user}
        activeTab={user.role === 'admin' ? 'admin' : activeTab}
        onChangeTab={(tab) => {
          if (user.role === 'admin') {
            setActiveTab('admin');
            return;
          }
          if (tab === 'admin') return;
          setActiveTab(tab);
        }}
        cartCount={totalCartUnits}
        onOpenCart={() => setIsCartOpen(true)}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {user.role === 'admin' ? (
          <AdminDashboard onDataChanged={triggerRefresh} />
        ) : (
          <>
            {activeTab === 'catalog' && (
              <CatalogPage
                cart={cart}
                onAddToCart={handleAddToCart}
                onOpenCart={() => setIsCartOpen(true)}
                refreshSignal={refreshSignal}
              />
            )}

            {activeTab === 'my-loans' && <MyLoansPage refreshSignal={refreshSignal} />}
          </>
        )}
      </main>

      {user.role === 'member' && (
        <LoanCartModal
          isOpen={isCartOpen}
          cart={cart}
          onClose={() => setIsCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveFromCart}
          onClearCart={() => setCart([])}
          onSubmitted={() => {
            triggerRefresh();
            setActiveTab('my-loans');
          }}
        />
      )}
    </div>
  );
}
