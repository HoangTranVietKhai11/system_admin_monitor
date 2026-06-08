import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { usersApi } from '../../services/api';
import { X, KeyRound, Loader2, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export default function ResetPasswordDialog({ username, onClose }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const mutation = useMutation({
    mutationFn: () => usersApi.resetPassword(username, newPassword),
    onSuccess: () => {
      setSuccess(true);
      setTimeout(() => { setSuccess(false); setNewPassword(''); setConfirm(''); onClose(); }, 1500);
    },
    onError: (err) => setError(err.response?.data?.message || 'Đặt lại mật khẩu thất bại'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) return setError('Mật khẩu tối thiểu 8 ký tự');
    if (newPassword !== confirm) return setError('Mật khẩu không khớp');
    mutation.mutate();
  };

  if (!username) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative z-10 w-full max-w-sm glass-card p-6 shadow-2xl animate-slide-in"
           style={{ boxShadow: '0 25px 60px rgba(0,0,0,0.5)' }}
           onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground text-sm">Đặt Lại Mật Khẩu</h2>
              <p className="text-xs text-muted-foreground font-mono">{username}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent">
            <X className="w-4 h-4" />
          </button>
        </div>

        {success ? (
          <div className="py-8 flex flex-col items-center gap-3 text-emerald-400">
            <CheckCircle2 className="w-10 h-10" />
            <p className="font-semibold text-sm">Đặt lại mật khẩu thành công!</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { key: 'newPassword', label: 'Mật khẩu mới *', value: newPassword, onChange: setNewPassword },
              { key: 'confirm', label: 'Xác nhận mật khẩu *', value: confirm, onChange: setConfirm },
            ].map(({ key, label, value, onChange }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-muted-foreground mb-1">{label}</label>
                <input type="password" value={value} onChange={e => onChange(e.target.value)}
                       className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                       placeholder="••••••••" />
              </div>
            ))}
            {error && <p className="text-xs text-destructive">{error}</p>}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-lg text-sm text-muted-foreground bg-secondary hover:bg-accent transition-all">Hủy</button>
              <button type="submit" disabled={mutation.isPending}
                      className="flex-1 py-2.5 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-500 transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                {mutation.isPending ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Đang đặt...</> : <><KeyRound className="w-3.5 h-3.5" />Đặt lại</>}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
