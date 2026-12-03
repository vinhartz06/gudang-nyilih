export type UserRole = 'admin' | 'member';

export type ItemCondition = 'Baik' | 'Rusak Ringan' | 'Perbaikan';

export type LoanStatus =
  | 'Menunggu'
  | 'Dipinjam'
  | 'Dikembalikan'
  | 'Terlambat'
  | 'Ditolak';

export interface User {
  user_id: number;
  nim: string | null;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  created_at?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Category {
  category_id: number;
  category_name: string;
  description: string | null;
}

export interface Item {
  item_id: number;
  category_id: number;
  category_name?: string;
  item_code: string;
  item_name: string;
  total_stock: number;
  available_stock: number;
  condition: ItemCondition;
  created_at?: string;
}

export interface LoanDetail {
  detail_id: number;
  item_id: number;
  item_code: string;
  item_name: string;
  category_name: string;
  quantity: number;
  return_condition: ItemCondition | string;
}

export interface Loan {
  loan_id: number;
  user_id: number;
  borrower_name: string;
  borrower_nim: string | null;
  borrower_phone: string;
  approved_by: number | null;
  approved_by_name: string | null;
  event_name: string;
  loan_date: string;
  due_date: string;
  return_date: string | null;
  status: LoanStatus;
  notes: string | null;
  created_at: string;
  items: LoanDetail[];
}

export interface CartItem {
  item: Item;
  quantity: number;
}

export interface InventoryLog {
  log_id: number;
  item_id: number;
  item_code: string;
  item_name: string;
  loan_id: number | null;
  event_name: string | null;
  change_type: 'KELUAR' | 'MASUK';
  qty_changed: number;
  logged_at: string;
}

export interface OverdueReportRow {
  loan_id: number;
  nama_peminjam: string;
  nomor_hp: string;
  event_name: string;
  tenggat_kembali: string;
  hari_terlambat: number;
  daftar_barang: string;
}

export interface UtilizationItemRow {
  item_code: string;
  item_name: string;
  category_name: string;
  total_stock: number;
  available_stock: number;
  sedang_dipinjam: number;
  total_mutasi_log: number;
}

export interface UtilizationCategoryRow {
  category_name: string;
  total_jenis_barang: number;
  total_unit_fisik: number;
  unit_tersedia: number;
}

export interface UtilizationReport {
  items: UtilizationItemRow[];
  categories: UtilizationCategoryRow[];
}

export interface PopularItemRow {
  item_code: string;
  item_name: string;
  frekuensi_dipinjam: number;
  total_unit_dipinjam: number;
}
