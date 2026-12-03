import { useCallback, useEffect, useState } from 'react';
import { Calendar, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Loan } from '../types';
import { showError } from '../utils/alert';
import { formatDate, getStatusBadgeClass } from '../utils/status';

interface MyLoansPageProps {
  refreshSignal: number;
}

export default function MyLoansPage({ refreshSignal }: MyLoansPageProps) {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLoans = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<Loan[]>('/loans');
      setLoans(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat daftar pinjaman.';
      await showError('Gagal Memuat Pinjaman', msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLoans();
  }, [loadLoans, refreshSignal]);

  const activeStatuses = new Set(['Menunggu', 'Dipinjam', 'Terlambat']);
  const activeLoans = loans.filter((l) => activeStatuses.has(l.status));
  const historyLoans = loans.filter((l) => !activeStatuses.has(l.status));

  const renderLoanCard = (loan: Loan) => (
    <article key={loan.loan_id} className="bg-surface border border-border rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-muted">Pinjaman #{loan.loan_id}</div>
          <h3 className="text-lg font-semibold text-ink">{loan.event_name}</h3>
          {loan.notes && <p className="text-sm text-muted mt-0.5">{loan.notes}</p>}
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeClass(loan.status)}`}>
          {loan.status}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm bg-canvas border border-border rounded-lg p-3.5">
        <div className="flex items-center gap-2 text-muted">
          <Calendar className="w-4 h-4 text-pine shrink-0" />
          <span>Pinjam: <strong className="text-ink">{formatDate(loan.loan_date)}</strong></span>
        </div>
        <div className="text-muted">
          Tenggat: <strong className="text-ink">{formatDate(loan.due_date)}</strong>
        </div>
        <div className="text-muted">
          {loan.return_date
            ? <>Dikembalikan: <strong className="text-ink">{formatDate(loan.return_date)}</strong></>
            : <>Disetujui oleh: <strong className="text-ink">{loan.approved_by_name || 'Menunggu Admin'}</strong></>}
        </div>
      </div>

      <div>
        <div className="text-sm font-medium text-ink mb-2">Daftar Barang</div>
        <ul className="divide-y divide-border border border-border rounded-lg">
          {loan.items.map((detail) => (
            <li
              key={detail.detail_id}
              className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"
            >
              <div>
                <span className="font-mono text-xs text-muted mr-2">{detail.item_code}</span>
                <span className="font-medium text-ink">{detail.item_name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-ink">{detail.quantity} unit</span>
                {loan.status === 'Dikembalikan' && (
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeClass(detail.return_condition)}`}>
                    {detail.return_condition}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold text-ink leading-tight">Pinjaman Saya</h1>
          <p className="text-muted mt-1">Pantau status pengajuan, tenggat pengembalian, dan riwayat Anda.</p>
        </div>

        <button
          type="button"
          onClick={() => void loadLoans()}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-border bg-surface hover:bg-subtle text-ink text-sm font-medium inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Muat Ulang</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-surface border border-border rounded-xl p-10 text-center text-muted">
          Memuat data pinjaman...
        </div>
      ) : loans.length === 0 ? (
        <div className="bg-surface border border-border rounded-xl p-10 text-center text-muted">
          Anda belum memiliki riwayat peminjaman.
        </div>
      ) : (
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-ink">
              Peminjaman Aktif & Menunggu ({activeLoans.length})
            </h2>
            {activeLoans.length === 0 ? (
              <p className="text-muted text-sm">Tidak ada peminjaman aktif saat ini.</p>
            ) : (
              <div className="space-y-4">{activeLoans.map(renderLoanCard)}</div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-ink">
              Riwayat Selesai ({historyLoans.length})
            </h2>
            {historyLoans.length === 0 ? (
              <p className="text-muted text-sm">Belum ada riwayat peminjaman selesai.</p>
            ) : (
              <div className="space-y-4">{historyLoans.map(renderLoanCard)}</div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
