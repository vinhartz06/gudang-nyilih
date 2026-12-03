import { Plus } from 'lucide-react';
import type { Item } from '../types';
import { getStatusBadgeClass } from '../utils/status';

interface ItemCardProps {
  item: Item;
  inCartQty: number;
  onAddToCart: (item: Item) => void;
}

export default function ItemCard({ item, inCartQty, onAddToCart }: ItemCardProps) {
  const isAvailable = item.available_stock > 0 && item.condition === 'Baik';
  const maxReached = inCartQty >= item.available_stock;

  return (
    <article className="bg-surface border border-border rounded-xl p-5 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-subtle text-muted border border-border">
            {item.item_code}
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(item.condition)}`}>
            {item.condition}
          </span>
        </div>

        <h3 className="text-lg font-semibold text-ink leading-snug">{item.item_name}</h3>
        <p className="text-sm text-muted mt-0.5">{item.category_name}</p>
      </div>

      <div className="space-y-3 pt-2 border-t border-border">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">Stok Tersedia</span>
          <span className="font-semibold text-ink">
            {item.available_stock} / {item.total_stock} unit
          </span>
        </div>

        <button
          type="button"
          disabled={!isAvailable || maxReached}
          onClick={() => onAddToCart(item)}
          className="w-full min-h-[44px] px-4 py-2 rounded-lg font-medium text-sm inline-flex items-center justify-center gap-2 transition-colors bg-pine hover:bg-pine-hover text-white disabled:bg-subtle disabled:text-muted disabled:border disabled:border-border disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          <span>
            {item.available_stock === 0
              ? 'Stok Habis'
              : item.condition !== 'Baik'
              ? `Kondisi: ${item.condition}`
              : maxReached
              ? `Maksimal di Keranjang (${inCartQty})`
              : inCartQty > 0
              ? `Tambah Lagi (${inCartQty} di keranjang)`
              : 'Tambah ke Keranjang'}
          </span>
        </button>
      </div>
    </article>
  );
}
