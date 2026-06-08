import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { formatDateShort } from '../../lib/utils';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card p-3 border border-white/10 text-xs space-y-1 shadow-2xl backdrop-blur-md">
      <p className="font-semibold text-white mb-2 pb-1 border-b border-white/5">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-3 py-0.5">
          <div className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_rgba(0,0,0,0.5)]" style={{ background: p.color }} />
          <span className="text-slate-400">{p.name}:</span>
          <span className="text-white font-bold ml-auto">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function FailLoginChart({ data = [], loading, mode = 'hourly' }) {
  const formatted = data.map(d => ({
    ...d,
    label: mode === 'hourly'
      ? (d.hour || '').substring(11, 16)
      : (d.date || '').substring(5),
  }));

  if (loading) {
    return (
      <div className="glass-card p-6 h-[320px]">
        <div className="h-6 w-48 bg-white/5 rounded animate-pulse mb-6" />
        <div className="h-[200px] bg-white/5 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h3 className="font-bold text-white text-base tracking-tight">Thống kê Truy cập</h3>
          <p className="text-xs text-slate-400 mt-1">
            {mode === 'hourly' ? 'Biến động theo giờ (24h)' : 'Thống kê theo ngày (7 ngày)'}
          </p>
        </div>
        <div className="flex items-center gap-4 text-[10px] font-semibold uppercase tracking-wider">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
            <span className="text-indigo-200">Thành công</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" />
            <span className="text-red-300">Thất bại</span>
          </div>
        </div>
      </div>

      {formatted.length === 0 ? (
        <div className="h-[200px] flex items-center justify-center text-slate-500 text-sm italic">
          Đang chờ dữ liệu từ máy chủ...
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={formatted} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="failGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="successGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} dy={10} />
            <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }} />
            <Area type="monotone" dataKey="success" name="Thành công" stroke="#6366f1" strokeWidth={3} fill="url(#successGrad)" dot={false} activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }} />
            <Area type="monotone" dataKey="failed_logins" name="Thất bại" stroke="#ef4444" strokeWidth={3} fill="url(#failGrad)" dot={false} activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
