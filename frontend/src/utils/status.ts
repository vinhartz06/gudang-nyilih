export function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'Tersedia':
    case 'Dikembalikan':
    case 'Baik':
    case 'MASUK':
      return 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]';
    case 'Dipinjam':
    case 'Menunggu':
    case 'Rusak Ringan':
      return 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]';
    case 'Terlambat':
    case 'Ditolak':
    case 'Perbaikan':
    case 'KELUAR':
      return 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]';
    default:
      return 'bg-subtle text-muted border border-border';
  }
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
