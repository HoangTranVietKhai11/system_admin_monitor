import React from 'react';
import { Activity, Cpu, HardDrive, Database, Clock, RefreshCw } from 'lucide-react';

export default function ServerHealthWidget({ health, loading }) {
  if (loading) {
    return (
      <div className="glass-card p-6 animate-pulse">
        <div className="h-6 bg-white/5 rounded w-1/3 mb-8" />
        <div className="space-y-8">
          {[1, 2, 3].map(i => (
            <div key={i} className="space-y-3">
              <div className="flex justify-between h-3 bg-white/5 rounded w-1/2" />
              <div className="h-2 bg-white/5 rounded w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const data = health || { cpuUsage: 0, ramUsage: 0, diskUsage: 0, uptime: 'N/A' };

  const getStatusColor = (val) => {
    if (val > 80) return 'text-red-500';
    if (val > 50) return 'text-orange-500';
    return 'text-emerald-400';
  };

  const getBarGradient = (val) => {
    if (val > 80) return 'from-red-600 to-red-400 shadow-[0_0_10px_rgba(239,68,68,0.3)]';
    if (val > 50) return 'from-orange-600 to-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.3)]';
    return 'from-emerald-600 to-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.3)]';
  };

  return (
    <div className="glass-card p-6 relative overflow-hidden group">
      {/* Background Decor */}
      <Activity className="absolute -right-6 -bottom-6 w-32 h-32 text-white/[0.02] -rotate-12 transition-transform group-hover:scale-110 duration-700" />
      
      <div className="flex items-center justify-between mb-8">
        <div>
          <h3 className="font-bold text-white text-base flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            Tài nguyên Server
          </h3>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Primary Controller</p>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full font-bold">
          <Clock className="w-3 h-3" />
          UPTIME: {data.uptime}
        </div>
      </div>

      <div className="space-y-6">
        {/* CPU */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2.5 text-slate-400">
              <Cpu className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-tight">CPU Workload</span>
            </div>
            <span className={`text-xs font-black font-mono ${getStatusColor(data.cpuUsage)}`}>
              {data.cpuUsage}%
            </span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full bg-gradient-to-r transition-all duration-1000 ${getBarGradient(data.cpuUsage)}`}
              style={{ width: `${data.cpuUsage}%` }}
            />
          </div>
        </div>

        {/* RAM */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2.5 text-slate-400">
              <Database className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-tight">RAM Allocation</span>
            </div>
            <span className={`text-xs font-black font-mono ${getStatusColor(data.ramUsage)}`}>
              {data.ramUsage}%
            </span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full bg-gradient-to-r transition-all duration-1000 ${getBarGradient(data.ramUsage)}`}
              style={{ width: `${data.ramUsage}%` }}
            />
          </div>
        </div>

        {/* Disk */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2.5 text-slate-400">
              <HardDrive className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-tight">Disk Storage (C:)</span>
            </div>
            <span className={`text-xs font-black font-mono ${getStatusColor(data.diskUsage)}`}>
              {data.diskUsage}%
            </span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full bg-gradient-to-r transition-all duration-1000 ${getBarGradient(data.diskUsage)}`}
              style={{ width: `${data.diskUsage}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-8 pt-5 border-t border-white/5 flex items-center justify-between">
        <div className="text-[9px] text-slate-600 font-black uppercase tracking-widest">
          Continuous Telemetry
        </div>
        <div className="flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-emerald-500 animate-ping" />
          <span className="text-[9px] text-emerald-500/80 font-bold uppercase">Online</span>
        </div>
      </div>
    </div>
  );
}
