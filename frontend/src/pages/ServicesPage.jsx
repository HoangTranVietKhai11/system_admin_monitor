import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { systemApi } from '../services/api';
import { 
  Settings, 
  Play, 
  Square, 
  RotateCw, 
  Search, 
  RefreshCw, 
  Activity,
  ShieldCheck,
  ShieldAlert,
  Info,
  Filter
} from 'lucide-react';

export default function ServicesPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Queries
  const { data: servicesData, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['system', 'services'],
    queryFn: async () => {
      const res = await systemApi.getServices();
      return res.data?.data || [];
    },
    refetchInterval: 30000, // Auto refresh every 30s
  });

  // Mutations
  const controlMutation = useMutation({
    mutationFn: ({ name, action }) => systemApi.controlService(name, action),
    onSuccess: () => {
      queryClient.invalidateQueries(['system', 'services']);
    },
  });

  const services = Array.isArray(servicesData) ? servicesData : [];

  const filteredServices = services.filter(s => {
    const matchesSearch = (s.Name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                         (s.DisplayName || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || s.Status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleControl = (name, action) => {
    if (window.confirm(`Are you sure you want to ${action} service "${name}"?`)) {
      controlMutation.mutate({ name, action });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Running': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'Stopped': return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'Paused': return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
      default: return 'text-muted-foreground bg-secondary/30 border-border';
    }
  };

  const stats = {
    total: services.length,
    running: services.filter(s => s.Status === 'Running').length,
    stopped: services.filter(s => s.Status === 'Stopped').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <Settings className="w-8 h-8 text-primary" />
            System Services
          </h1>
          <p className="text-muted-foreground mt-1">Manage Windows services on the core infrastructure server.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => refetch()}
            className="flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary/80 text-white rounded-md transition-all border border-border"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard 
          label="Total Services" 
          value={stats.total} 
          icon={<Settings className="w-5 h-5" />} 
          color="blue"
        />
        <StatCard 
          label="Running" 
          value={stats.running} 
          icon={<Activity className="w-5 h-5" />} 
          color="emerald"
        />
        <StatCard 
          label="Stopped" 
          value={stats.stopped} 
          icon={<Square className="w-5 h-5" />} 
          color="red"
        />
      </div>

      {/* Toolbar */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input 
            type="text" 
            placeholder="Search services by name or display name..."
            className="w-full pl-10 pr-4 py-2 bg-card/50 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50 text-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 text-sm text-muted-foreground whitespace-nowrap">
            <Filter className="w-4 h-4" />
            Filter Status:
          </div>
          <select 
            className="bg-card/50 border border-border rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Running">Running</option>
            <option value="Stopped">Stopped</option>
            <option value="Paused">Paused</option>
          </select>
        </div>
      </div>

      {/* Services Table */}
      <div className="glass-card overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <RefreshCw className="w-10 h-10 text-primary animate-spin mb-4" />
            <p className="text-muted-foreground animate-pulse">Loading system services...</p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center">
            <Settings className="w-12 h-12 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-medium text-white">No services found</h3>
            <p className="text-muted-foreground max-w-xs mx-auto">Try adjusting your filters or search term.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/50 border-b border-border">
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Service Name</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Display Name</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Start Type</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredServices.map((service, idx) => (
                  <tr key={idx} className="table-row-hover group">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-white font-mono">{service.Name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-muted-foreground max-w-md truncate" title={service.DisplayName}>
                        {service.DisplayName}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${getStatusColor(service.Status)}`}>
                        {service.Status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                        {service.StartType || 'Manual'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {service.Status === 'Stopped' ? (
                          <ActionButton 
                            onClick={() => handleControl(service.Name, 'start')}
                            icon={<Play className="w-3.5 h-3.5" />}
                            color="emerald"
                            label="Start"
                            loading={controlMutation.isLoading && controlMutation.variables?.name === service.Name}
                          />
                        ) : (
                          <>
                            <ActionButton 
                              onClick={() => handleControl(service.Name, 'stop')}
                              icon={<Square className="w-3.5 h-3.5" />}
                              color="red"
                              label="Stop"
                              loading={controlMutation.isLoading && controlMutation.variables?.name === service.Name}
                            />
                            <ActionButton 
                              onClick={() => handleControl(service.Name, 'restart')}
                              icon={<RotateCw className="w-3.5 h-3.5" />}
                              color="orange"
                              label="Restart"
                              loading={controlMutation.isLoading && controlMutation.variables?.name === service.Name}
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Advisory */}
      <div className="p-4 bg-orange-500/5 border border-orange-500/20 rounded-lg flex items-start gap-4">
        <ShieldAlert className="w-5 h-5 text-orange-400 mt-0.5" />
        <div>
          <h4 className="text-sm font-medium text-orange-300">Administrative Advisory</h4>
          <p className="text-xs text-orange-200/70 mt-1">
            Stopping or restarting critical services (e.g., AD DS, DNS, RPC) can cause significant infrastructure instability. 
            All service control actions are recorded in the system audit trail.
          </p>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color }) {
  const colors = {
    blue: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
    emerald: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    red: 'text-red-400 bg-red-400/10 border-red-400/20',
  };

  return (
    <div className="glass-card p-4 flex items-center gap-4">
      <div className={`p-3 rounded-lg border ${colors[color]}`}>
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold text-white">{value}</div>
        <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{label}</div>
      </div>
    </div>
  );
}

function ActionButton({ onClick, icon, color, label, loading }) {
  const colors = {
    emerald: 'text-emerald-400 hover:bg-emerald-500/10 border-emerald-500/20',
    red: 'text-red-400 hover:bg-red-500/10 border-red-500/20',
    orange: 'text-orange-400 hover:bg-orange-500/10 border-orange-500/20',
  };

  return (
    <button 
      onClick={onClick}
      disabled={loading}
      className={`p-1.5 rounded-md border transition-all flex items-center gap-1.5 ${colors[color]} ${loading ? 'opacity-50 cursor-wait' : ''}`}
      title={label}
    >
      {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : icon}
      <span className="text-[10px] font-bold uppercase pr-0.5">{label}</span>
    </button>
  );
}
