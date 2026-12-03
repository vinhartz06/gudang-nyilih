import { useCallback, useEffect, useState } from 'react';
import { Search, ShoppingBag } from 'lucide-react';
import { apiRequest } from '../api/client';
import ItemCard from '../components/ItemCard';
import type { CartItem, Category, Item } from '../types';
import { showError } from '../utils/alert';

interface CatalogPageProps {
  cart: CartItem[];
  onAddToCart: (item: Item) => void;
  onOpenCart: () => void;
  refreshSignal: number;
}

export default function CatalogPage({
  cart,
  onAddToCart,
  onOpenCart,
  refreshSignal,
}: CatalogPageProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadCategories = useCallback(async () => {
    try {
      const data = await apiRequest<Category[]>('/items/categories');
      setCategories(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat kategori.';
      await showError('Gagal Memuat Kategori', msg);
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (categoryId) params.set('category_id', categoryId);
      if (availableOnly) params.set('available_only', 'true');

      const queryString = params.toString();
      const data = await apiRequest<Item[]>(`/items${queryString ? `?${queryString}` : ''}`);
      setItems(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat katalog barang.';
      await showError('Gagal Memuat Katalog', msg);
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, availableOnly]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadItems();
  }, [loadItems, refreshSignal]);

  const totalCartUnits = cart.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold text-ink leading-tight">Katalog Barang</h1>
          <p className="text-muted mt-1">
            Pilih perlengkapan yang tersedia untuk kegiatan Anda, lalu ajukan lewat keranjang.
          </p>
        </div>

        {cart.length > 0 && (
          <button
            type="button"
            onClick={onOpenCart}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-pine hover:bg-pine-hover text-white font-medium inline-flex items-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Lihat Keranjang ({totalCartUnits} unit)</span>
          </button>
        )}
      </div>

      <div className="bg-surface border border-border rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5">
          <label htmlFor="search-items" className="block text-sm font-medium text-ink mb-1.5">
            Cari Nama atau Kode Barang
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="search-items"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Contoh: Proyektor atau INV-PRJ-01"
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-border bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
            />
          </div>
        </div>

        <div className="md:col-span-4">
          <label htmlFor="filter-category" className="block text-sm font-medium text-ink mb-1.5">
            Kategori
          </label>
          <select
            id="filter-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-border bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.category_id} value={cat.category_id}>
                {cat.category_name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex items-center min-h-[44px]">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="w-5 h-5 rounded border-border text-pine focus:ring-pine"
            />
            <span>Hanya yang tersedia</span>
          </label>
        </div>
      </div>

      {loading ? (
        <div className="bg-surface border border-border rounded-xl p-10 text-center text-muted">
          Memuat katalog barang...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-surface border border-border rounded-xl p-10 text-center text-muted">
          Tidak ada barang yang sesuai dengan filter pencarian Anda.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const existing = cart.find((entry) => entry.item.item_id === item.item_id);
            return (
              <ItemCard
                key={item.item_id}
                item={item}
                inCartQty={existing ? existing.quantity : 0}
                onAddToCart={onAddToCart}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
