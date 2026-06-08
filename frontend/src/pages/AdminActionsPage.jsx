import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../services/api';
import { ClipboardList, Check, X as XIcon } from 'lucide-react';
import { formatDate, timeAgo, cn } from '../lib/utils';

export default function AdminActionsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-actions'],
    queryFn: () => adminApi.getActions(100).then(r => r.data.data),
    refetchInterval: 30000,
  });

  const actions = data?.actions || [];

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Audit Trail</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Lịch sử thao tác của quản trị viên (hiển thị 100 giao dịch gần nhất)
        </p>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/40 bg-secondary/20">
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">Thời gian</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">Admin</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">Hành động</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">Mục tiêu</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground text-xs uppercase">Chi tiết</th>
                <th className="px-4 py-3 text-center font-semibold text-muted-foreground text-xs uppercase">Kết quả</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="p-4"><div className="h-4 bg-secondary/30 rounded animate-pulse" /></td></tr>
                ))
              ) : actions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-muted-foreground">
                    <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    Chưa có dữ liệu
                  </td>
                </tr>
              ) : (
                actions.map(action => (
                  <tr key={action.id} className="table-row-hover">
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(action.timestamp)}
                      <div className="text-[10px] opacity-70">{timeAgo(action.timestamp)}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-primary text-xs">{action.admin_username}</td>
                    <td className="px-4 py-3 font-medium text-foreground text-xs">
                      <span className="px-2 py-1 bg-secondary/50 rounded-md border border-border/50">
                        {action.action_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{action.target_username || '—'}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground max-w-md truncate" title={action.details}>{action.details || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      {action.is_success ? (
                        <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                      ) : (
                        <div className="flex flex-col items-center">
                          <XIcon className="w-4 h-4 text-destructive mx-auto" title={action.error_message} />
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
