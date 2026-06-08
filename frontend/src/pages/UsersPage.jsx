import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../services/api';
import { Search, Plus, Unlock, KeyRound, Trash2, Download, Filter, ChevronUp, ChevronDown, User, Edit2, Users } from 'lucide-react';
import { formatDate, timeAgo, cn } from '../lib/utils';
import CreateUserDialog from '../components/users/CreateUserDialog';
import ResetPasswordDialog from '../components/users/ResetPasswordDialog';
import EditUserDialog from '../components/users/EditUserDialog';

function StatusBadge({ isLocked, isEnabled }) {
  if (!isEnabled) return <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-secondary/50 text-muted-foreground border border-border/50 font-medium">• Vô hiệu</span>;
  if (isLocked) return <span className="badge-high text-[10px]">🔒 Bị khóa</span>;
  return <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">✓ Hoạt động</span>;
}

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [group, setGroup] = useState('');
  const [lockFilter, setLockFilter] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [sortField, setSortField] = useState('display_name');
  const [sortDir, setSortDir] = useState('asc');

  const params = {
    search: search || undefined,
    department: department || undefined,
    group: group || undefined,
    is_locked: lockFilter === 'locked' ? true : lockFilter === 'active' ? false : undefined,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['users', params],
    queryFn: () => usersApi.getAll(params).then(r => r.data.data),
    refetchInterval: 5000,
  });

  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: () => usersApi.getDepartments().then(r => r.data.data),
    staleTime: 60000,
  });

  const { data: groups } = useQuery({
    queryKey: ['groups'],
    queryFn: () => usersApi.getGroups().then(r => r.data.data),
    staleTime: 60000,
  });

  const unlockMutation = useMutation({
    mutationFn: (username) => usersApi.unlock(username),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (username) => usersApi.delete(username),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  });

  const users = (data?.users || []).sort((a, b) => {
    const va = a[sortField] || '', vb = b[sortField] || '';
    return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
  });

  const toggleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ChevronUp className="w-3 h-3 opacity-20" />;
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-primary" /> : <ChevronDown className="w-3 h-3 text-primary" />;
  };

  const handleDelete = (username) => {
    if (window.confirm(`Xác nhận xóa user "${username}"?`)) {
      deleteMutation.mutate(username);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Quản Lý Người Dùng</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {data?.total ?? '—'} người dùng trong Active Directory
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => usersApi.exportCsv(params)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-secondary text-foreground hover:bg-accent transition-all border border-border/50"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={() => setShowCreateDialog(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-all font-medium"
            style={{ boxShadow: '0 0 15px hsl(217 91% 60% / 0.3)' }}
          >
            <Plus className="w-4 h-4" />
            Tạo User
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Tìm kiếm username, tên, email, phòng ban..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
            />
          </div>
          <select
            value={department}
            onChange={e => setDepartment(e.target.value)}
            className="px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
          >
            <option value="">Tất cả phòng ban</option>
            {(departments || []).map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select
            value={group}
            onChange={e => setGroup(e.target.value)}
            className="px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
          >
            <option value="">Tất cả Nhóm (Group)</option>
            {(groups || []).map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          <select
            value={lockFilter}
            onChange={e => setLockFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="locked">Bị khóa</option>
          </select>
          {(search || department || group || lockFilter) && (
            <button onClick={() => { setSearch(''); setDepartment(''); setGroup(''); setLockFilter(''); }}
                    className="px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground bg-secondary/30 hover:bg-secondary transition-all">
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50 bg-secondary/20">
                {[
                  { field: 'username', label: 'Username' },
                  { field: 'display_name', label: 'Họ tên' },
                  { field: 'department', label: 'Phòng ban' },
                  { field: 'groups', label: 'Nhóm (Group)' },
                ].map(({ field, label }) => (
                  <th key={field}
                      onClick={() => toggleSort(field)}
                      className="px-4 py-3.5 text-left font-semibold text-muted-foreground text-xs uppercase tracking-wide cursor-pointer hover:text-foreground transition-colors select-none">
                    <div className="flex items-center gap-1.5">
                      {label}
                      <SortIcon field={field} />
                    </div>
                  </th>
                ))}
                <th className="px-4 py-3.5 text-left font-semibold text-muted-foreground text-xs uppercase tracking-wide">Trạng thái</th>
                <th className="px-4 py-3.5 text-left font-semibold text-muted-foreground text-xs uppercase tracking-wide">Đăng nhập cuối</th>
                <th className="px-4 py-3.5 text-left font-semibold text-muted-foreground text-xs uppercase tracking-wide">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-border/30">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-secondary/50 rounded animate-pulse" style={{ width: `${60 + Math.random() * 40}%` }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-muted-foreground">
                    <User className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    Không tìm thấy người dùng
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id}
                      className={cn(
                        'border-b border-border/30 table-row-hover transition-colors',
                        user.is_locked && 'bg-red-500/3'
                      )}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                             style={{ background: `hsl(${user.username.charCodeAt(0) * 10 % 360} 60% 35%)` }}>
                          {user.display_name?.charAt(0) || user.username.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-mono text-xs text-primary">{user.username}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">{user.display_name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-secondary/60 text-muted-foreground border border-border/40">
                        {user.department || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(user.groups || '').split(',').map((g, i) => g.trim() && (
                          <span key={i} className="px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-400 text-[10px] border border-blue-500/20">
                            {g.trim()}
                          </span>
                        ))}
                        {!user.groups && <span className="text-muted-foreground text-xs">—</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge isLocked={user.is_locked} isEnabled={user.is_enabled} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{timeAgo(user.last_logon)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {user.is_locked && (
                          <button
                            onClick={() => unlockMutation.mutate(user.username)}
                            disabled={unlockMutation.isPending}
                            title="Mở khóa tài khoản"
                            className="p-1.5 rounded-md text-emerald-400 hover:bg-emerald-500/15 transition-colors"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => setEditTarget(user)}
                          title="Chỉnh sửa thông tin"
                          className="p-1.5 rounded-md text-blue-400 hover:bg-blue-500/15 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setResetTarget(user.username)}
                          title="Đặt lại mật khẩu"
                          className="p-1.5 rounded-md text-orange-400 hover:bg-orange-500/15 transition-colors"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(user.username)}
                          title="Xóa user"
                          className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {/* Row count */}
        {!isLoading && users.length > 0 && (
          <div className="px-4 py-3 border-t border-border/30 text-xs text-muted-foreground">
            Hiển thị {users.length} / {data?.total} người dùng
          </div>
        )}
      </div>

      {/* Dialogs */}
      <CreateUserDialog
        open={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSuccess={() => {
          setShowCreateDialog(false);
          queryClient.invalidateQueries({ queryKey: ['users'] });
        }}
      />
      <EditUserDialog
        open={!!editTarget}
        user={editTarget}
        onClose={() => setEditTarget(null)}
        onSuccess={() => {
          setEditTarget(null);
          queryClient.invalidateQueries({ queryKey: ['users'] });
        }}
      />
      <ResetPasswordDialog
        username={resetTarget}
        onClose={() => setResetTarget(null)}
      />
    </div>
  );
}
