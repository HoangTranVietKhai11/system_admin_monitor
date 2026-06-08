import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { usersApi } from '../../services/api';
import { X, UserPlus, Loader2, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';

const DEPARTMENTS = ['IT', 'Finance', 'HR', 'Marketing', 'Engineering', 'Sales', 'Legal', 'Operations'];

export default function CreateUserDialog({ open, onClose, onSuccess }) {
  const [form, setForm] = useState({
    username: '', displayName: '', email: '', department: 'IT', title: '', groups: '', password: '', confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);

  const mutation = useMutation({
    mutationFn: (data) => usersApi.create(data),
    onSuccess: () => {
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setForm({ username: '', displayName: '', email: '', department: 'IT', title: '', groups: '', password: '', confirmPassword: '' });
        onSuccess?.();
      }, 1500);
    },
    onError: (err) => {
      setErrors({ submit: err.response?.data?.message || 'Tạo user thất bại' });
    },
  });

  const validate = () => {
    const e = {};
    if (!form.username.trim()) e.username = 'Bắt buộc';
    else if (!/^[a-zA-Z0-9._-]+$/.test(form.username)) e.username = 'Chỉ dùng a-z, 0-9, . _ -';
    if (!form.displayName.trim()) e.displayName = 'Bắt buộc';
    if (!form.email.trim() || !form.email.includes('@')) e.email = 'Email không hợp lệ';
    if (!form.password || form.password.length < 8) e.password = 'Tối thiểu 8 ký tự';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Mật khẩu không khớp';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const { confirmPassword, ...data } = form;
    mutation.mutate(data);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative z-10 w-full max-w-md glass-card p-6 shadow-2xl animate-slide-in"
        style={{ boxShadow: '0 25px 60px rgba(0,0,0,0.5), 0 0 0 1px hsl(217 33% 22%)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
              <UserPlus className="w-4 h-4 text-primary" />
            </div>
            <h2 className="font-semibold text-foreground">Tạo User Mới</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        {success ? (
          <div className="py-10 flex flex-col items-center gap-3 text-emerald-400">
            <CheckCircle2 className="w-12 h-12" style={{ filter: 'drop-shadow(0 0 12px hsl(160 84% 39%))' }} />
            <p className="font-semibold">Tạo user thành công!</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {[
              { key: 'username', label: 'Username *', placeholder: 'john.smith', mono: true },
              { key: 'displayName', label: 'Họ và tên *', placeholder: 'John Smith' },
              { key: 'email', label: 'Email *', placeholder: 'john.smith@company.local', type: 'email' },
              { key: 'title', label: 'Chức danh', placeholder: 'Senior Engineer' },
            ].map(({ key, label, placeholder, mono, type }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-muted-foreground mb-1">{label}</label>
                <input
                  type={type || 'text'}
                  placeholder={placeholder}
                  value={form[key]}
                  onChange={e => { setForm(f => ({ ...f, [key]: e.target.value })); setErrors(x => ({ ...x, [key]: undefined })); }}
                  className={cn(
                    'w-full px-3 py-2 rounded-lg bg-secondary/50 border text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all',
                    mono && 'font-mono',
                    errors[key] ? 'border-destructive/50' : 'border-border'
                  )}
                />
                {errors[key] && <p className="text-xs text-destructive mt-0.5">{errors[key]}</p>}
              </div>
            ))}

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Phòng ban *</label>
              <select
                value={form.department}
                onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Nhóm (phân tách bằng dấu phẩy)</label>
              <input
                type="text"
                placeholder="Domain Admins, Marketing..."
                value={form.groups}
                onChange={e => setForm(f => ({ ...f, groups: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>

            {[
              { key: 'password', label: 'Mật khẩu *', placeholder: '••••••••' },
              { key: 'confirmPassword', label: 'Xác nhận mật khẩu *', placeholder: '••••••••' },
            ].map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-muted-foreground mb-1">{label}</label>
                <input
                  type="password"
                  placeholder={placeholder}
                  value={form[key]}
                  onChange={e => { setForm(f => ({ ...f, [key]: e.target.value })); setErrors(x => ({ ...x, [key]: undefined })); }}
                  className={cn(
                    'w-full px-3 py-2 rounded-lg bg-secondary/50 border text-sm text-foreground placeholder:text-muted-foreground/40 font-mono focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all',
                    errors[key] ? 'border-destructive/50' : 'border-border'
                  )}
                />
                {errors[key] && <p className="text-xs text-destructive mt-0.5">{errors[key]}</p>}
              </div>
            ))}

            {errors.submit && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                {errors.submit}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button type="button" onClick={onClose}
                      className="flex-1 py-2.5 rounded-lg text-sm text-muted-foreground bg-secondary hover:bg-accent transition-all">
                Hủy
              </button>
              <button type="submit"
                      disabled={mutation.isPending}
                      className="flex-1 py-2.5 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                {mutation.isPending ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang tạo...</> : <><UserPlus className="w-3.5 h-3.5" /> Tạo user</>}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
