import { cn } from '../../lib/utils';

export default function StatCard({ title, value, icon: Icon, trend, trendLabel, colorClass, loading }) {
  return (
    <div className={cn('glass-card p-5 space-y-3', colorClass)}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-muted-foreground/60">{title}</span>
        {Icon && (
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/5 border border-white/10">
            <Icon className="w-5 h-5 text-indigo-400" />
          </div>
        )}
      </div>
      
      <div className="space-y-1">
        {loading ? (
          <div className="h-10 w-24 bg-white/5 rounded-lg animate-pulse" />
        ) : (
          <div className="stat-value tabular-nums">{value ?? '—'}</div>
        )}
        
        {trendLabel && (
          <div className={cn(
            'text-[10px] inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border',
            trend === 'up' 
              ? 'bg-red-500/10 border-red-500/20 text-red-400' 
              : trend === 'down' 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-white/5 border-white/10 text-muted-foreground'
          )}>
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            {trendLabel}
          </div>
        )}
      </div>
    </div>
  );
}
