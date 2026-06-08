import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { alertsApi } from '../services/api';
import { Bell, CheckCircle2, ShieldAlert, AlertTriangle, Lock, Clock, Search, Send } from 'lucide-react';
import { getSeverityConfig, getAlertTypeLabel, formatDate, timeAgo, cn } from '../lib/utils';

const ALERT_ICONS = {
  BRUTE_FORCE: ShieldAlert,
  PASSWORD_SPRAY: AlertTriangle,
  ACCOUNT_LOCKED: Lock,
};

export default function AlertsPage() {
  const queryClient = useQueryClient();
  const [filterResolved, setFilterResolved] = useState('false'); // 'all', 'true', 'false'
  const [filterSeverity, setFilterSeverity] = useState('');

  const params = {
    resolved: filterResolved === 'all' ? undefined : filterResolved === 'true',
    severity: filterSeverity || undefined,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['alerts', params],
    queryFn: () => alertsApi.getAll(params).then(r => r.data.data),
    refetchInterval: 15000,
  });

  const resolveMutation = useMutation({
    mutationFn: (id) => alertsApi.resolve(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      queryClient.invalidateQueries({ queryKey: ['alerts-unresolved'] });
    },
  });

  const runDetectionMutation = useMutation({
    mutationFn: () => alertsApi.runDetection(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      queryClient.invalidateQueries({ queryKey: ['alerts-unresolved'] });
      alert('Quét thành công!');
    },
  });

  const testTelegramMutation = useMutation({
    mutationFn: () => alertsApi.testTelegram(),
    onSuccess: () => alert('Đã gửi tin nhắn thử nghiệm đến Telegram!'),
    onError: (err) => alert('Gửi thất bại: ' + (err.response?.data?.message || err.message)),
  });

  const alerts = data?.alerts || [];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Cảnh Báo Bảo Mật</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Quản lý các sự cố an ninh mạng được phát hiện tự động
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => testTelegramMutation.mutate()}
            disabled={testTelegramMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm bg-secondary text-foreground hover:bg-accent transition-all border border-border/50 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {testTelegramMutation.isPending ? 'Đang gửi...' : 'Test Telegram'}
          </button>
          <button
            onClick={() => runDetectionMutation.mutate()}
            disabled={runDetectionMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-all font-medium disabled:opacity-60"
          >
            <Search className="w-4 h-4" />
            {runDetectionMutation.isPending ? 'Đang quét...' : 'Quét thủ công'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3">
        <select value={filterResolved} onChange={e => setFilterResolved(e.target.value)}
                className="px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
          <option value="false">Chưa xử lý</option>
          <option value="true">Đã xử lý</option>
          <option value="all">Tất cả</option>
        </select>
        <select value={filterSeverity} onChange={e => setFilterSeverity(e.target.value)}
                className="px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
          <option value="">Tất cả mức độ</option>
          <option value="critical">Nghiêm trọng</option>
          <option value="high">Cao</option>
          <option value="medium">Trung bình</option>
        </select>
      </div>

      {/* List */}
      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass-card p-5 h-28 animate-pulse bg-secondary/20" />
          ))
        ) : alerts.length === 0 ? (
          <div className="glass-card py-16 flex flex-col items-center justify-center text-muted-foreground">
            <Bell className="w-10 h-10 mb-3 opacity-30" />
            <p>Không tìm thấy cảnh báo nào.</p>
          </div>
        ) : (
          alerts.map(alert => {
            const Icon = ALERT_ICONS[alert.alert_type] || Bell;
            const sev = getSeverityConfig(alert.severity);
            
            return (
              <div key={alert.id}
                   className={cn(
                     'glass-card p-5 transition-all duration-200 flex gap-4 items-start',
                     alert.is_resolved ? 'opacity-60 grayscale-[0.5]' : 'border-l-4 border-l-[hsl(var(--destructive))]'
                   )}>
                <div className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
                  alert.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
                  alert.severity === 'high' ? 'bg-orange-500/20 text-orange-400' : 'bg-yellow-500/20 text-yellow-400'
                )}>
                  <Icon className="w-6 h-6" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={sev.className}>{sev.icon} {sev.label}</span>
                        <span className="text-sm font-semibold text-foreground">
                          {getAlertTypeLabel(alert.alert_type)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">{alert.details}</p>
                      
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-3 text-xs text-muted-foreground/80 font-mono">
                        {alert.username && <span>Target: <span className="text-foreground">{alert.username}</span></span>}
                        {alert.source_ip && <span>IP: <span className="text-foreground">{alert.source_ip}</span></span>}
                        {alert.fail_count > 0 && <span>Fail count: <span className="text-foreground">{alert.fail_count}</span></span>}
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDate(alert.detected_at)} ({timeAgo(alert.detected_at)})</span>
                      </div>
                    </div>
                    
                    <div className="shrink-0 flex flex-col items-end gap-2">
                      {alert.is_resolved ? (
                        <div className="flex items-center gap-1 text-sm text-emerald-400 bg-emerald-400/10 px-3 py-1.5 rounded-lg border border-emerald-400/20">
                          <CheckCircle2 className="w-4 h-4" />
                          Đã xử lý
                        </div>
                      ) : (
                        <button
                          onClick={() => resolveMutation.mutate(alert.id)}
                          disabled={resolveMutation.isPending}
                          className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/20 transition-all active:scale-95 disabled:opacity-50"
                        >
                          Đánh dấu đã xử lý
                        </button>
                      )}
                      {alert.resolved_at && (
                        <span className="text-[10px] text-muted-foreground">
                          Xử lý lúc: {formatDate(alert.resolved_at)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
