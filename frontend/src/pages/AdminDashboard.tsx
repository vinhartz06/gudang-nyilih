import { FormEvent, useCallback, useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, ClipboardCheck, Edit3, PackagePlus, RefreshCw, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import type {
  Category,
  InventoryLog,
  Item,
  ItemCondition,
  Loan,
  OverdueReportRow,
  PopularItemRow,
  UtilizationReport,
} from '../types';
import { confirmAction, confirmReturn, showError, showToast } from '../utils/alert';
import { formatDate, getStatusBadgeClass } from '../utils/status';

type AdminTab = 'inventory' | 'loans' | 'reports';

interface AdminDashboardProps {
  onDataChanged: () => void;
}

export default function AdminDashboard({ onDataChanged }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('loans');
  const [loading, setLoading] = useState(false);

  // Inventory state
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [showItemForm, setShowItemForm] = useState(false);
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formTotalStock, setFormTotalStock] = useState('1');
  const [formAvailableStock, setFormAvailableStock] = useState('1');
  const [formCondition, setFormCondition] = useState<ItemCondition>('Baik');

  // Loans state
  const [loans, setLoans] = useState<Loan[]>([]);

  // Reports state
  const [overdue, setOverdue] = useState<OverdueReportRow[]>([]);
  const [utilization, setUtilization] = useState<UtilizationReport | null>(null);
  const [popular, setPopular] = useState<PopularItemRow[]>([]);
  const [logs, setLogs] = useState<InventoryLog[]>([]);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsData, catsData] = await Promise.all([
        apiRequest<Item[]>('/items'),
        apiRequest<Category[]>('/items/categories'),
      ]);
      setItems(itemsData);
      setCategories(catsData);
      if (!formCategoryId && catsData.length > 0) {
        setFormCategoryId(String(catsData[0].category_id));
      }
    } catch (err) {
      await showError('Gagal Memuat Barang', err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  }, [formCategoryId]);

  const loadLoans = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<Loan[]>('/loans');
      setLoans(data);
    } catch (err) {
      await showError('Gagal Memuat Peminjaman', err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const [overdueData, utilData, popData, logsData] = await Promise.all([
        apiRequest<OverdueReportRow[]>('/reports/overdue'),
        apiRequest<UtilizationReport>('/reports/utilization'),
        apiRequest<PopularItemRow[]>('/reports/popular'),
        apiRequest<InventoryLog[]>('/reports/logs'),
      ]);
      setOverdue(overdueData);
      setUtilization(utilData);
      setPopular(popData);
      setLogs(logsData);
    } catch (err) {
      await showError('Gagal Memuat Laporan', err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'inventory') void loadInventory();
    if (activeTab === 'loans') void loadLoans();
    if (activeTab === 'reports') void loadReports();
  }, [activeTab, loadInventory, loadLoans, loadReports]);

  function openNewItemForm() {
    setEditingItem(null);
    setFormCode('');
    setFormName('');
    setFormTotalStock('1');
    setFormAvailableStock('1');
    setFormCondition('Baik');
    if (categories.length > 0) setFormCategoryId(String(categories[0].category_id));
    setShowItemForm(true);
  }

  function openEditItemForm(item: Item) {
    setEditingItem(item);
    setFormCategoryId(String(item.category_id));
    setFormCode(item.item_code);
    setFormName(item.item_name);
    setFormTotalStock(String(item.total_stock));
    setFormAvailableStock(String(item.available_stock));
    setFormCondition(item.condition);
    setShowItemForm(true);
  }

  async function handleSaveItem(e: FormEvent) {
    e.preventDefault();
    try {
      if (editingItem) {
        await apiRequest(`/items/${editingItem.item_id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            category_id: Number(formCategoryId),
            item_name: formName,
            total_stock: Number(formTotalStock),
            available_stock: Number(formAvailableStock),
            condition: formCondition,
          }),
        });
        showToast('Data barang berhasil diperbarui.');
      } else {
        await apiRequest('/items', {
          method: 'POST',
          body: JSON.stringify({
            category_id: Number(formCategoryId),
            item_code: formCode,
            item_name: formName,
            total_stock: Number(formTotalStock),
            condition: formCondition,
          }),
        });
        showToast('Barang baru berhasil ditambahkan.');
      }

      setShowItemForm(false);
      await loadInventory();
      onDataChanged();
    } catch (err) {
      await showError('Gagal Menyimpan Barang', err instanceof Error ? err.message : 'Error');
    }
  }

  async function handleApprove(loan: Loan) {
    const ok = await confirmAction({
      title: 'Setujui Peminjaman?',
      html: `<p>Setujui peminjaman <strong>${loan.event_name}</strong> oleh <strong>${loan.borrower_name}</strong>?</p>`,
      confirmText: 'Ya, Setujui',
    });
    if (!ok) return;

    try {
      await apiRequest(`/loans/${loan.loan_id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Dipinjam' }),
      });
      showToast('Peminjaman disetujui.');
      await loadLoans();
      onDataChanged();
    } catch (err) {
      await showError('Gagal Menyetujui', err instanceof Error ? err.message : 'Error');
    }
  }

  async function handleReject(loan: Loan) {
    const ok = await confirmAction({
      title: 'Tolak Peminjaman?',
      html: `<p>Tolak pengajuan <strong>${loan.event_name}</strong>? Stok yang dipesan akan otomatis dikembalikan.</p>`,
      confirmText: 'Ya, Tolak',
    });
    if (!ok) return;

    try {
      await apiRequest(`/loans/${loan.loan_id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Ditolak' }),
      });
      showToast('Peminjaman ditolak dan stok dipulihkan.', 'info');
      await loadLoans();
      onDataChanged();
    } catch (err) {
      await showError('Gagal Menolak', err instanceof Error ? err.message : 'Error');
    }
  }

  async function handleReturn(loan: Loan) {
    const itemSummary = loan.items.map((d) => `${d.item_name} (${d.quantity}x)`).join(', ');
    const returnCondition = await confirmReturn({
      borrowerName: loan.borrower_name,
      eventName: loan.event_name,
      itemSummary,
    });
    if (!returnCondition) return;

    try {
      await apiRequest(`/loans/${loan.loan_id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'Dikembalikan',
          return_condition: returnCondition,
        }),
      });
      showToast('Barang ditandai dikembalikan & stok otomatis bertambah!');
      await loadLoans();
      onDataChanged();
    } catch (err) {
      await showError('Gagal Memproses Pengembalian', err instanceof Error ? err.message : 'Error');
    }
  }

  const tabBtnClass = (tab: AdminTab) =>
    `min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors ${
      activeTab === tab
        ? 'bg-pine text-white'
        : 'bg-surface border border-border text-muted hover:text-ink hover:bg-subtle'
    }`;

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-border bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine';

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold text-ink leading-tight">Dashboard Admin</h1>
          <p className="text-muted mt-1">
            Kelola inventaris, persetujuan peminjaman, pengembalian, dan laporan SQL.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setActiveTab('loans')} className={tabBtnClass('loans')}>
            <ClipboardCheck className="w-4 h-4" />
            <span>Kelola Peminjaman</span>
          </button>
          <button type="button" onClick={() => setActiveTab('inventory')} className={tabBtnClass('inventory')}>
            <PackagePlus className="w-4 h-4" />
            <span>Kelola Barang</span>
          </button>
          <button type="button" onClick={() => setActiveTab('reports')} className={tabBtnClass('reports')}>
            <BarChart3 className="w-4 h-4" />
            <span>Laporan & Audit</span>
          </button>
        </div>
      </div>

      {activeTab === 'loans' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-ink">Daftar Semua Peminjaman ({loans.length})</h2>
            <button
              type="button"
              onClick={() => void loadLoans()}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-border bg-surface hover:bg-subtle text-sm font-medium inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Muat Ulang</span>
            </button>
          </div>

          {loading ? (
            <div className="bg-surface border border-border rounded-xl p-8 text-center text-muted">
              Memuat data peminjaman...
            </div>
          ) : loans.length === 0 ? (
            <div className="bg-surface border border-border rounded-xl p-8 text-center text-muted">
              Belum ada data peminjaman.
            </div>
          ) : (
            <div className="space-y-4">
              {loans.map((loan) => (
                <article key={loan.loan_id} className="bg-surface border border-border rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono text-muted">
                        #{loan.loan_id} · {loan.borrower_name} ({loan.borrower_nim || 'Admin'}) · {loan.borrower_phone}
                      </div>
                      <h3 className="text-lg font-semibold text-ink">{loan.event_name}</h3>
                      <p className="text-sm text-muted">
                        Pinjam: {formatDate(loan.loan_date)} · Tenggat: {formatDate(loan.due_date)}
                        {loan.return_date && ` · Kembali: ${formatDate(loan.return_date)}`}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeClass(loan.status)}`}>
                      {loan.status}
                    </span>
                  </div>

                  <div className="text-sm bg-canvas border border-border rounded-lg p-3">
                    <strong>Barang:</strong>{' '}
                    {loan.items.map((d) => `${d.item_name} (${d.quantity}x)`).join(', ')}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {loan.status === 'Menunggu' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleApprove(loan)}
                          className="min-h-[44px] px-4 py-2 rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-medium inline-flex items-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Setujui Peminjaman</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReject(loan)}
                          className="min-h-[44px] px-4 py-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] text-sm font-medium inline-flex items-center gap-2"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Tolak</span>
                        </button>
                      </>
                    )}

                    {(loan.status === 'Dipinjam' || loan.status === 'Terlambat') && (
                      <button
                        type="button"
                        onClick={() => void handleReturn(loan)}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-medium inline-flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Tandai Dikembalikan</span>
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-ink">Master Inventaris ({items.length})</h2>
            <button
              type="button"
              onClick={openNewItemForm}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <PackagePlus className="w-4 h-4" />
              <span>Tambah Barang</span>
            </button>
          </div>

          {showItemForm && (
            <form
              onSubmit={handleSaveItem}
              className="bg-surface border border-border rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-ink">
                  {editingItem ? `Edit Barang: ${editingItem.item_code}` : 'Tambah Barang Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowItemForm(false)}
                  className="text-sm text-muted hover:text-ink underline"
                >
                  Tutup Form
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">Kategori</label>
                <select
                  required
                  value={formCategoryId}
                  onChange={(e) => setFormCategoryId(e.target.value)}
                  className={inputClass}
                >
                  {categories.map((c) => (
                    <option key={c.category_id} value={c.category_id}>
                      {c.category_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">Kode Barang</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingItem)}
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  placeholder="INV-PRJ-02"
                  className={`${inputClass} disabled:bg-subtle`}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">Nama Barang</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Proyektor Epson"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">Total Stok</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={formTotalStock}
                  onChange={(e) => setFormTotalStock(e.target.value)}
                  className={inputClass}
                />
              </div>

              {editingItem && (
                <div>
                  <label className="block text-sm font-medium text-ink mb-1.5">Stok Tersedia</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formAvailableStock}
                    onChange={(e) => setFormAvailableStock(e.target.value)}
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">Kondisi</label>
                <select
                  value={formCondition}
                  onChange={(e) => setFormCondition(e.target.value as ItemCondition)}
                  className={inputClass}
                >
                  <option value="Baik">Baik</option>
                  <option value="Rusak Ringan">Rusak Ringan</option>
                  <option value="Perbaikan">Perbaikan</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowItemForm(false)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-border bg-subtle text-muted font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-pine hover:bg-pine-hover text-white font-medium"
                >
                  Simpan Barang
                </button>
              </div>
            </form>
          )}

          <div className="bg-surface border border-border rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-subtle border-b border-border text-sm text-muted">
                  <th className="py-3 px-4 font-medium">Kode</th>
                  <th className="py-3 px-4 font-medium">Nama Barang</th>
                  <th className="py-3 px-4 font-medium">Kategori</th>
                  <th className="py-3 px-4 font-medium">Stok</th>
                  <th className="py-3 px-4 font-medium">Kondisi</th>
                  <th className="py-3 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {items.map((item) => (
                  <tr key={item.item_id}>
                    <td className="py-3 px-4 font-mono text-xs text-muted">{item.item_code}</td>
                    <td className="py-3 px-4 font-medium text-ink">{item.item_name}</td>
                    <td className="py-3 px-4 text-muted">{item.category_name}</td>
                    <td className="py-3 px-4 text-ink">
                      {item.available_stock} / {item.total_stock}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeClass(item.condition)}`}>
                        {item.condition}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditItemForm(item)}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg border border-border hover:bg-subtle text-ink inline-flex items-center gap-1.5"
                      >
                        <Edit3 className="w-4 h-4" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-ink">Laporan Operasional & Audit SQL</h2>
            <button
              type="button"
              onClick={() => void loadReports()}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-border bg-surface hover:bg-subtle text-sm font-medium inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Muat Ulang</span>
            </button>
          </div>

          <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
            <h3 className="text-lg font-semibold text-ink">1. Laporan Keterlambatan Pengembalian</h3>
            {overdue.length === 0 ? (
              <p className="text-sm text-muted">Tidak ada peminjaman yang terlambat saat ini.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-subtle border-b border-border text-muted">
                      <th className="py-2.5 px-3">Peminjam</th>
                      <th className="py-2.5 px-3">No. HP</th>
                      <th className="py-2.5 px-3">Kegiatan</th>
                      <th className="py-2.5 px-3">Tenggat</th>
                      <th className="py-2.5 px-3">Terlambat</th>
                      <th className="py-2.5 px-3">Daftar Barang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {overdue.map((row) => (
                      <tr key={row.loan_id}>
                        <td className="py-2.5 px-3 font-medium text-ink">{row.nama_peminjam}</td>
                        <td className="py-2.5 px-3 font-mono text-xs">{row.nomor_hp}</td>
                        <td className="py-2.5 px-3">{row.event_name}</td>
                        <td className="py-2.5 px-3">{formatDate(row.tenggat_kembali)}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#991B1B]">{row.hari_terlambat} hari</td>
                        <td className="py-2.5 px-3">{row.daftar_barang}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {utilization && (
            <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
              <h3 className="text-lg font-semibold text-ink">2. Ringkasan Utilisasi Stok & Mutasi</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-subtle border-b border-border text-muted">
                      <th className="py-2.5 px-3">Kode</th>
                      <th className="py-2.5 px-3">Barang</th>
                      <th className="py-2.5 px-3">Total</th>
                      <th className="py-2.5 px-3">Tersedia</th>
                      <th className="py-2.5 px-3">Sedang Dipinjam</th>
                      <th className="py-2.5 px-3">Total Mutasi Log</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {utilization.items.map((row) => (
                      <tr key={row.item_code}>
                        <td className="py-2.5 px-3 font-mono text-xs text-muted">{row.item_code}</td>
                        <td className="py-2.5 px-3 font-medium text-ink">{row.item_name}</td>
                        <td className="py-2.5 px-3">{row.total_stock}</td>
                        <td className="py-2.5 px-3">{row.available_stock}</td>
                        <td className="py-2.5 px-3 font-semibold">{row.sedang_dipinjam}</td>
                        <td className="py-2.5 px-3">{row.total_mutasi_log}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
              <h3 className="text-lg font-semibold text-ink">3. Barang Paling Sering Dipinjam</h3>
              {popular.length === 0 ? (
                <p className="text-sm text-muted">Belum ada data peminjaman.</p>
              ) : (
                <ul className="divide-y divide-border text-sm">
                  {popular.map((p) => (
                    <li key={p.item_code} className="py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-mono text-xs text-muted mr-2">{p.item_code}</span>
                        <span className="font-medium text-ink">{p.item_name}</span>
                      </div>
                      <span className="text-muted">
                        {p.total_unit_dipinjam} unit ({p.frekuensi_dipinjam}x)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
              <h3 className="text-lg font-semibold text-ink">4. Jejak Audit Stok (`inventory_logs`)</h3>
              {logs.length === 0 ? (
                <p className="text-sm text-muted">Belum ada log mutasi stok.</p>
              ) : (
                <ul className="divide-y divide-border text-sm max-h-80 overflow-y-auto">
                  {logs.map((log) => (
                    <li key={log.log_id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium mr-2 ${getStatusBadgeClass(log.change_type)}`}>
                          {log.change_type}
                        </span>
                        <span className="font-medium text-ink">{log.item_name}</span>
                        <span className="text-xs text-muted block mt-0.5">
                          {log.event_name || 'Transaksi'} · {formatDate(log.logged_at)}
                        </span>
                      </div>
                      <span className="font-semibold text-ink shrink-0">{log.qty_changed} unit</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
