import { ClipboardList, LogOut, Package, ShieldCheck, ShoppingBag } from 'lucide-react';
import type { User } from '../types';

export type NavTab = 'catalog' | 'my-loans' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  cartCount: number;
  onOpenCart: () => void;
  onLogout: () => void;
}

export default function Navbar({
  user,
  activeTab,
  onChangeTab,
  cartCount,
  onOpenCart,
  onLogout,
}: NavbarProps) {
  const navBtnClass = (isActive: boolean) =>
    `min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors ${
      isActive
        ? 'bg-pine-tint text-pine border border-pine/20'
        : 'text-muted hover:text-ink hover:bg-subtle'
    }`;

  return (
    <header className="bg-surface border-b border-border sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-pine-tint border border-pine/20 flex items-center justify-center text-pine font-semibold">
            GN
          </div>
          <div>
            <div className="text-lg font-semibold text-ink leading-tight">Gudang Nyilih</div>
            <div className="text-xs text-muted">Ambil, pakai, balikin.</div>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-2" aria-label="Navigasi utama">
          {user.role === 'member' ? (
            <>
              <button
                type="button"
                onClick={() => onChangeTab('catalog')}
                className={navBtnClass(activeTab === 'catalog')}
              >
                <Package className="w-4 h-4" />
                <span>Katalog Barang</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('my-loans')}
                className={navBtnClass(activeTab === 'my-loans')}
              >
                <ClipboardList className="w-4 h-4" />
                <span>Pinjaman Saya</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onChangeTab('admin')}
              className={navBtnClass(activeTab === 'admin')}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Dashboard Admin</span>
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {user.role === 'member' && (
            <button
              type="button"
              onClick={onOpenCart}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-subtle text-ink text-sm font-medium inline-flex items-center gap-2"
            >
              <ShoppingBag className="w-4 h-4 text-pine" />
              <span>Keranjang</span>
              {cartCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-pine text-white">
                  {cartCount}
                </span>
              )}
            </button>
          )}

          <div className="hidden sm:flex flex-col items-end text-right px-2">
            <span className="text-sm font-medium text-ink leading-tight">{user.full_name}</span>
            <span className="text-xs text-muted capitalize">
              {user.role === 'admin' ? 'Pengurus Gudang' : 'Peminjam'}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-border text-muted hover:text-ink hover:bg-subtle text-sm font-medium inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
