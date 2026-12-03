import Swal from 'sweetalert2';
import type { ItemCondition } from '../types';

const BASE_MODAL_STYLE = {
  background: '#FFFFFF',
  color: '#1F2937',
  confirmButtonColor: '#2E6F65',
  cancelButtonColor: '#F3F4F6',
  buttonsStyling: true,
  customClass: {
    popup: 'rounded-xl border border-[#E5E7EB] shadow-sm',
    title: 'text-xl font-semibold text-[#1F2937]',
    htmlContainer: 'text-base text-[#4B5563]',
    confirmButton:
      'min-h-[44px] px-5 py-2.5 rounded-lg font-medium text-white bg-[#2E6F65] hover:bg-[#245850]',
    cancelButton:
      'min-h-[44px] px-5 py-2.5 rounded-lg font-medium text-[#4B5563] bg-[#F3F4F6] border border-[#E5E7EB]',
  },
  showClass: { popup: '' },
  hideClass: { popup: '' },
};

export async function confirmAction(options: {
  title: string;
  html: string;
  confirmText?: string;
  cancelText?: string;
}): Promise<boolean> {
  const result = await Swal.fire({
    ...BASE_MODAL_STYLE,
    icon: 'question',
    iconColor: '#2E6F65',
    title: options.title,
    html: options.html,
    showCancelButton: true,
    confirmButtonText: options.confirmText || 'Ya, Lanjutkan',
    cancelButtonText: options.cancelText || 'Batal',
    reverseButtons: true,
  });

  return result.isConfirmed;
}

export async function confirmReturn(options: {
  borrowerName: string;
  eventName: string;
  itemSummary: string;
}): Promise<ItemCondition | null> {
  const result = await Swal.fire({
    ...BASE_MODAL_STYLE,
    icon: 'question',
    iconColor: '#2E6F65',
    title: 'Konfirmasi Pengembalian',
    html: `
      <div class="text-left space-y-2 text-base text-[#4B5563]">
        <p><strong>Peminjam:</strong> ${options.borrowerName}</p>
        <p><strong>Kegiatan:</strong> ${options.eventName}</p>
        <p><strong>Barang:</strong> ${options.itemSummary}</p>
        <p class="pt-1 text-sm text-[#4B5563]">Pilih kondisi barang saat dikembalikan:</p>
      </div>
    `,
    input: 'select',
    inputOptions: {
      Baik: 'Baik',
      'Rusak Ringan': 'Rusak Ringan',
      Perbaikan: 'Perbaikan',
    },
    inputValue: 'Baik',
    showCancelButton: true,
    confirmButtonText: 'Ya, Tandai Dikembalikan',
    cancelButtonText: 'Batal',
    reverseButtons: true,
  });

  if (!result.isConfirmed) return null;
  return (result.value as ItemCondition) || 'Baik';
}

export async function showError(title: string, message: string): Promise<void> {
  await Swal.fire({
    ...BASE_MODAL_STYLE,
    icon: 'error',
    iconColor: '#991B1B',
    title,
    text: message,
    confirmButtonText: 'Mengerti',
  });
}

export function showToast(
  message: string,
  icon: 'success' | 'info' | 'warning' | 'error' = 'success'
): void {
  void Swal.fire({
    toast: true,
    position: 'top-end',
    icon,
    title: message,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    background: '#FFFFFF',
    color: '#1F2937',
    customClass: {
      popup: 'rounded-xl border border-[#E5E7EB] shadow-sm',
    },
  });
}
