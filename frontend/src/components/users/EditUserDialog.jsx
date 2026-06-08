import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export default function EditUserDialog({ open, onClose, onSuccess, user }) {
  const [formData, setFormData] = useState({
    displayName: '',
    email: '',
    department: '',
    title: '',
    groups: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user) {
      setFormData({
        displayName: user.display_name || '',
        email: user.email || '',
        department: user.department || '',
        title: user.title || '',
        groups: user.groups || '',
      });
    }
  }, [user]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const { usersApi } = await import('../../services/api');
      await usersApi.update(user.username, formData);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể cập nhật người dùng');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-card w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-4 border-b border-border/50 bg-secondary/30">
          <h2 className="text-lg font-semibold text-foreground">Chỉnh sửa người dùng</h2>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-secondary transition-colors text-muted-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Username</label>
            <input
              type="text"
              value={user.username}
              disabled
              className="w-full px-3 py-2 rounded-lg bg-secondary/30 border border-border/50 text-sm text-muted-foreground font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Họ tên</label>
            <input
              type="text"
              required
              value={formData.displayName}
              onChange={e => setFormData(d => ({ ...d, displayName: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              placeholder="Nguyễn Văn A"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={e => setFormData(d => ({ ...d, email: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              placeholder="email@domain.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Phòng ban</label>
              <input
                type="text"
                required
                value={formData.department}
                onChange={e => setFormData(d => ({ ...d, department: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                placeholder="IT, HR..."
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Chức danh</label>
              <input
                type="text"
                value={formData.title}
                onChange={e => setFormData(d => ({ ...d, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                placeholder="Manager..."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Nhóm (phân tách bằng dấu phẩy)</label>
            <input
              type="text"
              value={formData.groups}
              onChange={e => setFormData(d => ({ ...d, groups: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              placeholder="Domain Admins, Marketing..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-all font-medium disabled:opacity-50"
              style={{ boxShadow: '0 0 15px hsl(var(--primary) / 0.2)' }}
            >
              {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
