import { AlertTriangle, ShieldAlert, Lock, CheckCircle2, Clock, MoreVertical } from 'lucide-react';
import { getSeverityConfig, getAlertTypeLabel, timeAgo, cn } from '../../lib/utils';

const ALERT_ICONS = {
  BRUTE_FORCE: ShieldAlert,
  PASSWORD_SPRAY: AlertTriangle,
  ACCOUNT_LOCKED: Lock,
};

export default function RecentAlerts({ alerts = [], loading, onResolve }) {
  if (loading) {
    return (
      <div className="glass-card p-6">
        <div className="h-6 w-40 bg-white/5 rounded animate-pulse mb-6" />
        {[1,2,3,4].map(i => (
          <div key={i} className="flex gap-4 mb-4">
            <div className="w-10 h-10 bg-white/5 rounded-xl animate-pulse shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-white/5 rounded animate-pulse w-3/4" />
              <div className="h-3 bg-white/5 rounded animate-pulse w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const unresolvedCount = alerts.filter(a => !a.is_resolved).length;

  return (
    <div className="glass-card flex flex-col h-full overflow-hidden">
      <div className="p-6 pb-4 flex items-center justify-between border-b border-white/5">
        <div>
          <h3 className="font-bold text-white text-base">Cảnh báo An ninh</h3>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Threat Detection</p>
        </div>
        {unresolvedCount > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
            <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
            <span className="text-[10px] font-black text-red-400">{unresolvedCount} NEW</span>
          </div>
        )}
      </div>

      <div className="flex-1 p-4 overflow-y-auto space-y-3 scrollbar-hide">
        {alerts.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 py-10 opacity-40">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <p className="text-sm font-bold text-slate-400">Hệ thống an toàn</p>
          </div>
        ) : (
          alerts.slice(0, 6).map((alert) => {
            const Icon = ALERT_ICONS[alert.alert_type] || AlertTriangle;
            const config = getSeverityConfig(alert.severity);
            const isCritical = alert.severity === 'critical';

            return (
              <div key={alert.id}
                   className={cn(
                     'group relative flex items-start gap-4 p-4 rounded-2xl border transition-all duration-300',
                     alert.is_resolved
                       ? 'bg-white/[0.01] border-white/5 opacity-50'
                       : isCritical
                         ? 'bg-red-500/[0.03] border-red-500/20 hover:border-red-500/40'
                         : 'bg-white/[0.03] border-white/10 hover:border-white/20'
                   )}>
                <div className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm border',
                  isCritical 
                    ? 'bg-red-500/20 border-red-500/30 text-red-500' 
                    : 'bg-orange-500/20 border-orange-500/30 text-orange-500'
                )}>
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={cn(
                      'text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded border',
                      isCritical ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-orange-500/10 border-orange-500/20 text-orange-400'
                    )}>
                      {alert.severity}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {timeAgo(alert.detected_at)}
                    </span>
                  </div>
                  
                  <h4 className="text-sm font-bold text-white mb-1 tracking-tight truncate">
                    {getAlertTypeLabel(alert.alert_type)}
                  </h4>
                  
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {alert.username && (
                      <span className="text-[10px] text-slate-400 font-mono">User: <span className="text-white">{alert.username}</span></span>
                    )}
                    {alert.source_ip && (
                      <span className="text-[10px] text-slate-400 font-mono">IP: <span className="text-white">{alert.source_ip}</span></span>
                    )}
                  </div>
                </div>

                {!alert.is_resolved && onResolve && (
                  <button
                    onClick={() => onResolve(alert.id)}
                    className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 px-3 py-1 rounded-lg bg-emerald-500 text-white text-[10px] font-bold shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
                  >
                    RESOLVE
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {alerts.length > 0 && (
        <div className="p-4 bg-white/[0.02] border-t border-white/5 text-center">
          <button className="text-[10px] font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-widest">
            Xem tất cả cảnh báo
          </button>
        </div>
      )}
    </div>
  );
}
