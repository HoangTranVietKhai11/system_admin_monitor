import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { logsApi } from '../services/api';
import { Search, Download, Filter } from 'lucide-react';
import { formatDate, getEventLabel, cn } from '../lib/utils';

const EVENT_TYPES = [
  { value: '', label: 'Tất cả sự kiện' },
  { value: '4625', label: '4625 — Login thất bại' },
  { value: '4740', label: '4740 — Tài khoản bị khóa' },
  { value: '4624', label: '4624 — Login thành công' },
];

export default function LogsPage() {
  const [filters, setFilters] = useState({ event_id: '', username: '', source_ip: '', date_from: '', date_to: '', page: 1, limit: 50 });

  const { data, isLoading } = useQuery({
    queryKey: ['logs', filters],
    queryFn: () => logsApi.getAll(Object.fromEntries(Object.entries(filters).filter(([,v]) => v !== ''))).then(r => r.data.data),
    refetchInterval: 5000,
  });

  const update = (key, val) => setFilters(f => ({ ...f, [key]: val, page: 1 }));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Security Logs</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Windows Event Log — EventId 4624, 4625, 4740
          </p>
        </div>
        <button onClick={() => logsApi.exportCsv(filters)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-secondary text-foreground hover:bg-accent transition-all border border-border/50">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <select value={filters.event_id} onChange={e => update('event_id', e.target.value)}
                  className="px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
            {EVENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input placeholder="Username..." value={filters.username} onChange={e => update('username', e.target.value)}
                   className="w-full pl-9 pr-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40" />
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input placeholder="Source IP..." value={filters.source_ip} onChange={e => update('source_ip', e.target.value)}
                   className="w-full pl-9 pr-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40" />
          </div>
          <input type="date" value={filters.date_from} onChange={e => update('date_from', e.target.value)}
                 className="px-3 py-2 rounded-lg bg-secondary/50 border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {isLoading ? 'Đang tải...' : `${data?.total ?? 0} sự kiện`}
          </span>
          <div className="flex items-center gap-2">
            {[50, 100, 200].map(l => (
              <button key={l} onClick={() => setFilters(f => ({ ...f, limit: l, page: 1 }))}
                      className={cn('px-2 py-1 rounded text-xs transition-all', filters.limit === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/40 bg-secondary/20">
                {['Event ID', 'Thời gian', 'Username', 'Source IP', 'Máy trạm', 'Trạng thái'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-semibold text-muted-foreground uppercase tracking-wide text-[10px]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="border-b border-border/20">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-3.5 bg-secondary/40 rounded animate-pulse" /></td>
                    ))}
                  </tr>
                ))
              ) : (data?.events || []).map((evt) => {
                const { label, color, bg } = getEventLabel(evt.event_id);
                return (
                  <tr key={evt.id} className="border-b border-border/20 table-row-hover">
                    <td className="px-4 py-3">
                      <span className={cn('px-2 py-0.5 rounded border font-mono font-bold', bg, color)}>{evt.event_id}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground font-mono whitespace-nowrap">{formatDate(evt.timestamp)}</td>
                    <td className="px-4 py-3 font-mono text-foreground">{evt.username || '—'}</td>
                    <td className="px-4 py-3 font-mono">
                      <span className={evt.source_ip?.startsWith('10.') || evt.source_ip?.startsWith('172.16') ? 'text-red-400' : 'text-muted-foreground'}>
                        {evt.source_ip || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{evt.workstation_name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={cn('font-medium', color)}>{label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.total > filters.limit && (
          <div className="px-4 py-3 border-t border-border/30 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Trang {filters.page} / {Math.ceil(data.total / filters.limit)}
            </span>
            <div className="flex gap-1">
              <button onClick={() => setFilters(f => ({ ...f, page: Math.max(1, f.page - 1) }))}
                      disabled={filters.page === 1}
                      className="px-3 py-1.5 rounded text-xs bg-secondary text-foreground hover:bg-accent disabled:opacity-40">← Trước</button>
              <button onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
                      disabled={filters.page >= Math.ceil(data.total / filters.limit)}
                      className="px-3 py-1.5 rounded text-xs bg-secondary text-foreground hover:bg-accent disabled:opacity-40">Tiếp →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
