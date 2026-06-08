import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).format(new Date(dateStr));
  } catch { return dateStr; }
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit', month: '2-digit',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date(dateStr));
  } catch { return dateStr; }
}

export function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} giờ trước`;
  return `${Math.floor(hrs / 24)} ngày trước`;
}

export function getEventLabel(eventId) {
  const labels = {
    4624: { label: 'Đăng nhập thành công', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    4625: { label: 'Đăng nhập thất bại', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
    4740: { label: 'Tài khoản bị khóa', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
  };
  return labels[eventId] || { label: `Event ${eventId}`, color: 'text-muted-foreground', bg: 'bg-muted/20 border-border' };
}

export function getSeverityConfig(severity) {
  const configs = {
    critical: { className: 'badge-critical', label: 'Nghiêm trọng', icon: '🔴' },
    high: { className: 'badge-high', label: 'Cao', icon: '🟠' },
    medium: { className: 'badge-medium', label: 'Trung bình', icon: '🟡' },
    low: { className: 'badge-low', label: 'Thấp', icon: '🔵' },
  };
  return configs[severity] || configs.medium;
}

export function getAlertTypeLabel(alertType) {
  const labels = {
    BRUTE_FORCE: 'Tấn công Brute Force',
    PASSWORD_SPRAY: 'Password Spray Attack',
    ACCOUNT_LOCKED: 'Tài khoản bị khóa',
  };
  return labels[alertType] || alertType;
}
