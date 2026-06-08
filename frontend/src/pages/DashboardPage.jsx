import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Shield, Lock, UserCheck, AlertTriangle, ShieldAlert, TrendingUp, RefreshCw } from 'lucide-react';
import { usersApi, logsApi, alertsApi, adApi } from '../services/api';
import StatCard from '../components/dashboard/StatCard';
import FailLoginChart from '../components/dashboard/FailLoginChart';
import RecentAlerts from '../components/dashboard/RecentAlerts';
import ServerHealthWidget from '../components/dashboard/ServerHealthWidget';
import { getEventLabel, timeAgo, formatDate } from '../lib/utils';
import { useState } from 'react';

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const [chartMode, setChartMode] = useState('hourly');

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['user-stats'],
    queryFn: () => usersApi.getStats().then(r => r.data.data),
    refetchInterval: 5000,
  });

  const { data: hourlyData, isLoading: hourlyLoading } = useQuery({
    queryKey: ['logs-hourly'],
    queryFn: () => logsApi.getHourlyStats(24).then(r => r.data.data),
    refetchInterval: 5000,
  });

  const { data: dailyData, isLoading: dailyLoading } = useQuery({
    queryKey: ['logs-daily'],
    queryFn: () => logsApi.getDailyStats(7).then(r => r.data.data),
    refetchInterval: 5000,
  });

  const { data: alertsData, isLoading: alertsLoading } = useQuery({
    queryKey: ['alerts-unresolved'],
    queryFn: () => alertsApi.getUnresolved().then(r => r.data.data),
    refetchInterval: 5000,
  });

  const { data: recentEvents, isLoading: eventsLoading } = useQuery({
    queryKey: ['recent-events'],
    queryFn: () => logsApi.getRecent().then(r => r.data.data),
    refetchInterval: 5000,
  });

  const { data: attackersData } = useQuery({
    queryKey: ['top-attackers'],
    queryFn: () => logsApi.getTopAttackers().then(r => r.data.data),
    refetchInterval: 5000,
  });

  const { data: healthData, isLoading: healthLoading } = useQuery({
    queryKey: ['system-health'],
    queryFn: () => adApi.getHealth().then(r => r.data.data),
    refetchInterval: 5000,
  });

  const resolveMutation = useMutation({
    mutationFn: (id) => alertsApi.resolve(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts-unresolved'] });
    },
  });

  const chartData = chartMode === 'hourly' ? hourlyData : dailyData;
  const chartLoading = chartMode === 'hourly' ? hourlyLoading : dailyLoading;

  const totalFails = (hourlyData || []).reduce((s, d) => s + (d.failed_logins || 0), 0);
  const criticalAlerts = (alertsData?.alerts || []).filter(a => a.severity === 'critical').length;

  return (
    <div className="space-y-8 animate-fade-in max-w-[1600px] mx-auto pb-10">
      {/* Premium Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 text-[10px] font-bold uppercase tracking-widest border border-indigo-500/20">
              Enterprise Security
            </span>
            <div className="flex items-center gap-1.5 text-emerald-400 text-[10px] font-medium ml-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Monitoring
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">Hệ thống Giám sát</h1>
          <p className="text-slate-400 text-sm mt-1 max-w-lg">
            Trung tâm điều hành an ninh hạ tầng IT. Dữ liệu được đồng bộ trực tiếp từ Active Directory.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={() => queryClient.invalidateQueries()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-sm font-medium hover:bg-white/10 transition-all active:scale-95"
          >
            <RefreshCw className="w-4 h-4" />
            Làm mới
          </button>
          <div className="h-10 w-[1px] bg-white/10 mx-1 hidden md:block" />
          <div className="text-right hidden md:block">
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Phiên bản</p>
            <p className="text-xs text-white font-mono">v2.1.0-stable</p>
          </div>
        </div>
      </div>

      {/* Critical alert banner */}
      {criticalAlerts > 0 && (
        <div className="flex items-center gap-4 p-5 rounded-2xl bg-red-500/10 border border-red-500/20 animate-pulse">
          <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
            <ShieldAlert className="w-6 h-6 text-red-500" />
          </div>
          <div className="flex-1">
            <p className="text-lg font-bold text-white leading-tight">
              Phát hiện {criticalAlerts} lỗ hổng nghiêm trọng!
            </p>
            <p className="text-sm text-red-400/80 mt-1">Yêu cầu quản trị viên kiểm tra nhật ký sự kiện ngay lập tức để ngăn chặn xâm nhập.</p>
          </div>
          <button className="px-5 py-2 rounded-xl bg-red-500 text-white text-sm font-bold shadow-lg shadow-red-500/25 hover:bg-red-600 transition-all">
            Xử lý ngay
          </button>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        <StatCard title="Người dùng AD" value={statsData?.total} icon={Users} loading={statsLoading} trendLabel="Đang quản lý" />
        <StatCard title="Trực tuyến" value={statsData?.active} icon={UserCheck} loading={statsLoading} trend="down" trendLabel="Hợp lệ" />
        <StatCard title="Tài khoản Khóa" value={statsData?.locked} icon={Lock} loading={statsLoading} 
                  trend={statsData?.locked > 0 ? 'up' : undefined} 
                  trendLabel={statsData?.locked > 0 ? 'Cần mở khóa' : 'An toàn'} />
        <StatCard title="Login Thất bại" value={totalFails} icon={Shield} loading={hourlyLoading} 
                  trend={totalFails > 50 ? 'up' : 'down'} 
                  trendLabel={totalFails > 50 ? 'Rủi ro cao' : 'Bình thường'} />
        <StatCard title="Cảnh báo Đỏ" value={alertsData?.count || 0} icon={AlertTriangle} loading={alertsLoading} 
                  trend={alertsData?.count > 0 ? 'up' : undefined} 
                  trendLabel={alertsData?.count > 0 ? 'Chưa giải quyết' : 'Sạch'} />
      </div>

      {/* Charts + Alerts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              Phân tích Lưu lượng
            </h2>
            <div className="flex p-1 bg-white/5 rounded-xl border border-white/10">
              {['hourly', 'daily'].map(m => (
                <button key={m} onClick={() => setChartMode(m)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          chartMode === m
                            ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                            : 'text-slate-400 hover:text-white'
                        }`}>
                  {m === 'hourly' ? '24 Giờ' : '7 Ngày'}
                </button>
              ))}
            </div>
          </div>
          <FailLoginChart data={chartData || []} loading={chartLoading} mode={chartMode} />
        </div>

        <RecentAlerts
          alerts={alertsData?.alerts || []}
          loading={alertsLoading}
          onResolve={(id) => resolveMutation.mutate(id)}
        />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <div className="glass-card p-6 h-full">
          <h3 className="font-bold text-white text-base mb-6 flex items-center justify-between">
            Sự kiện Bảo mật
            <span className="text-[10px] bg-white/5 px-2 py-1 rounded text-slate-500 font-mono">LIVE FEED</span>
          </h3>
          {eventsLoading ? (
            <div className="space-y-3">
              {[1,2,3,4,5,6].map(i => <div key={i} className="h-12 bg-white/5 rounded-xl animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {(recentEvents || []).slice(0, 8).map((evt) => {
                const { label, color, bg } = getEventLabel(evt.event_id);
                return (
                  <div key={evt.id} className="group flex items-center gap-4 p-3 rounded-xl bg-white/[0.02] border border-transparent hover:border-white/10 hover:bg-white/[0.05] transition-all cursor-default">
                    <div className={`w-10 h-10 rounded-lg border ${bg} ${color} flex items-center justify-center text-[10px] font-bold font-mono shadow-sm`}>
                      {evt.event_id}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white truncate">{evt.username || 'N/A'}</p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">{evt.source_ip || 'Internal'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 font-medium">{timeAgo(evt.timestamp)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <ServerHealthWidget health={healthData} loading={healthLoading} />

        <div className="glass-card p-6 h-full">
          <h3 className="font-bold text-white text-base mb-6 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-red-500" />
            Nguồn Tấn công Phổ biến
          </h3>
          {!attackersData || attackersData.length === 0 ? (
            <div className="h-[300px] flex items-center justify-center text-slate-500 text-sm italic">Sạch bóng quân thù</div>
          ) : (
            <div className="space-y-5">
              {(attackersData || []).slice(0, 6).map((atk, idx) => {
                const maxCount = attackersData[0]?.fail_count || 1;
                const pct = Math.round((atk.fail_count / maxCount) * 100);
                return (
                  <div key={atk.source_ip} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="w-6 text-[10px] font-bold text-slate-600 font-mono">0{idx + 1}</span>
                        <span className="text-xs font-bold text-white font-mono tracking-tight">{atk.source_ip}</span>
                      </div>
                      <span className="text-[10px] font-black text-red-500 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">{atk.fail_count} ATTACKS</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-red-500 to-orange-500 transition-all duration-1000"
                           style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
