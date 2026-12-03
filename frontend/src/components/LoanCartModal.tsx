import { FormEvent, useState } from 'react';
import { Minus, Plus, Send, Trash2, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { CartItem } from '../types';
import { confirmAction, showError, showToast } from '../utils/alert';

interface LoanCartModalProps {
  isOpen: boolean;
  cart: CartItem[];
  onClose: () => void;
  onUpdateQty: (itemId: number, delta: number) => void;
  onRemoveItem: (itemId: number) => void;
  onClearCart: () => void;
  onSubmitted: () => void;
}

export default function LoanCartModal({
  isOpen,
  cart,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSubmitted,
}: LoanCartModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [eventName, setEventName] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;

    const totalUnits = cart.reduce((sum, entry) => sum + entry.quantity, 0);
    const confirmed = await confirmAction({
      title: 'Ajukan Peminjaman?',
      html: `
        <div class="text-left space-y-1.5 text-base text-[#4B5563]">
          <p><strong>Kegiatan:</strong> ${eventName}</p>
          <p><strong>Tanggal Kembali:</strong> ${dueDate}</p>
          <p><strong>Total Barang:</strong> ${cart.length} jenis (${totalUnits} unit)</p>
        </div>
      `,
      confirmText: 'Ya, Ajukan Peminjaman',
      cancelText: 'Periksa Lagi',
    });

    if (!confirmed) return;

    setSubmitting(true);
    try {
      await apiRequest('/loans', {
        method: 'POST',
        body: JSON.stringify({
          event_name: eventName,
          due_date: dueDate,
          notes,
          items: cart.map((entry) => ({
            item_id: entry.item.item_id,
            quantity: entry.quantity,
          })),
        }),
      });

      showToast('Pengajuan peminjaman berhasil dikirim!');
      setEventName('');
      setNotes('');
      onClearCart();
      onSubmitted();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mengajukan peminjaman.';
      await showError('Pengajuan Gagal', message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-cart-title"
    >
      <div className="bg-surface border border-border rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div>
            <h2 id="loan-cart-title" className="text-xl font-semibold text-ink">
              Keranjang Peminjaman
            </h2>
            <p className="text-sm text-muted">Periksa jumlah barang dan isi detail kegiatan Anda.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 rounded-lg border border-border text-muted hover:text-ink hover:bg-subtle inline-flex items-center gap-1.5 text-sm"
          >
            <X className="w-4 h-4" />
            <span>Tutup</span>
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="py-10 text-center text-muted">
            Keranjang masih kosong. Silakan pilih barang dari katalog terlebih dahulu.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div className="space-y-3">
              {cart.map(({ item, quantity }) => (
                <div
                  key={item.item_id}
                  className="p-3.5 rounded-lg border border-border bg-canvas flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-medium text-ink">{item.item_name}</div>
                    <div className="text-xs text-muted">
                      {item.item_code} · Tersedia {item.available_stock} unit
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.item_id, -1)}
                      disabled={quantity <= 1}
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-border bg-surface text-ink hover:bg-subtle disabled:opacity-40 inline-flex items-center justify-center"
                      aria-label={`Kurangi jumlah ${item.item_name}`}
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center font-semibold text-ink">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.item_id, 1)}
                      disabled={quantity >= item.available_stock}
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-border bg-surface text-ink hover:bg-subtle disabled:opacity-40 inline-flex items-center justify-center"
                      aria-label={`Tambah jumlah ${item.item_name}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.item_id)}
                      className="min-h-[44px] px-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] text-sm font-medium inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label htmlFor="event_name" className="block text-sm font-medium text-ink mb-1.5">
                Nama Kegiatan / Keperluan
              </label>
              <input
                id="event_name"
                type="text"
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="Contoh: Seminar Nasional Teknologi"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-border bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
              />
            </div>

            <div>
              <label htmlFor="due_date" className="block text-sm font-medium text-ink mb-1.5">
                Tanggal Rencana Kembali
              </label>
              <input
                id="due_date"
                type="date"
                required
                min={today}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-border bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
              />
              <p className="text-xs text-muted mt-1">
                Tanggal kembali harus sama dengan atau setelah hari ini.
              </p>
            </div>

            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-ink mb-1.5">
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                id="notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Digunakan di Aula Utama"
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 py-2.5 rounded-lg border border-border bg-subtle text-muted hover:text-ink font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-pine hover:bg-pine-hover text-white font-medium inline-flex items-center gap-2 disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Mengirim...' : 'Ajukan Peminjaman'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
