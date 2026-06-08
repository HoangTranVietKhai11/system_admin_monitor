import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Shield, Bell, ClipboardList,
  LogOut, ChevronLeft, ChevronRight, Activity, Menu, X,
  Database, Terminal, Settings
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { alertsApi } from '../../services/api';
import { cn } from '../../lib/utils';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/users', icon: Users, label: 'Người dùng' },
  { to: '/ad-explorer', icon: Database, label: 'AD Explorer' },
  { to: '/services', icon: Settings, label: 'Windows Services' },
  { to: '/terminal', icon: Terminal, label: 'Remote Terminal' },
  { to: '/logs', icon: Shield, label: 'Security Logs' },
  { to: '/alerts', icon: Bell, label: 'Cảnh báo' },
  { to: '/admin-actions', icon: ClipboardList, label: 'Audit Trail' },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const { data: alertData } = useQuery({
    queryKey: ['alerts-unresolved'],
    queryFn: () => alertsApi.getUnresolved().then(r => r.data.data),
    refetchInterval: 5000,
  });
  const alertCount = alertData?.count || 0;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className={cn(
      'flex flex-col h-full transition-all duration-300 ease-in-out relative',
      'bg-sidebar border-r border-sidebar-border',
      collapsed ? 'w-16' : 'w-60'
    )}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-sidebar-border overflow-hidden">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
             style={{ background: 'linear-gradient(135deg, hsl(217 91% 60%), hsl(280 84% 60%))', boxShadow: '0 0 12px hsl(217 91% 60% / 0.4)' }}>
          <Activity className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="font-bold text-sm text-sidebar-foreground leading-none">IT Monitor</p>
            <p className="text-[10px] text-sidebar-accent-foreground mt-0.5 opacity-60">Enterprise Security</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-1">
        {NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 relative group',
              isActive
                ? 'bg-sidebar-primary/15 text-sidebar-primary border border-sidebar-primary/20'
                : 'text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent',
              collapsed && 'justify-center px-2'
            )}
          >
            {({ isActive }) => (
              <>
                <Icon className={cn('w-4 h-4 shrink-0', isActive && 'text-sidebar-primary')} />
                {!collapsed && <span>{label}</span>}
                {label === 'Cảnh báo' && alertCount > 0 && (
                  <span className={cn(
                    'ml-auto shrink-0 min-w-5 h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center',
                    'bg-red-500 text-white pulse-critical',
                    collapsed && 'absolute -top-1 -right-1 min-w-4 h-4'
                  )}>
                    {alertCount > 99 ? '99+' : alertCount}
                  </span>
                )}
                {/* Tooltip for collapsed */}
                {collapsed && (
                  <div className="absolute left-full ml-3 px-2.5 py-1.5 bg-popover border border-border rounded-md text-xs text-popover-foreground whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-lg">
                    {label}
                    {label === 'Cảnh báo' && alertCount > 0 && <span className="ml-1 text-red-400">({alertCount})</span>}
                  </div>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User info + logout */}
      <div className="p-3 border-t border-sidebar-border">
        {!collapsed && (
          <div className="flex items-center gap-2.5 px-2 py-2 mb-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                 style={{ background: 'linear-gradient(135deg, hsl(217 91% 60%), hsl(280 84% 60%))' }}>
              {user?.displayName?.charAt(0) || 'A'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-sidebar-foreground truncate">{user?.displayName}</p>
              <p className="text-[10px] text-sidebar-accent-foreground opacity-60 truncate">{user?.role}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm',
            'text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-150',
            collapsed && 'justify-center'
          )}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Đăng xuất</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(c => !c)}
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-sidebar border border-sidebar-border text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent flex items-center justify-center shadow-md transition-all duration-150 z-10"
      >
        {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>
    </aside>
  );
}
