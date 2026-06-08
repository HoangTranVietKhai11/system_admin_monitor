import { useState, useEffect } from 'react';
import { Shield, AlertTriangle, Eye, EyeOff, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function LoginPage() {
  const { login, loading, error, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated, navigate]);

  // Generate background particles
  useEffect(() => {
    setParticles(Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 3 + 1,
      delay: Math.random() * 4,
      duration: Math.random() * 4 + 4,
    })));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!form.username.trim() || !form.password) {
      setLocalError('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    const result = await login(form.username.trim(), form.password);
    if (result.success) navigate('/', { replace: true });
    else setLocalError(result.message);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
         style={{ background: 'hsl(222 47% 8%)' }}>

      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-5"
             style={{ background: 'radial-gradient(circle, hsl(217 91% 60%), transparent)', filter: 'blur(60px)', animation: 'pulse 6s ease-in-out infinite' }} />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-5"
             style={{ background: 'radial-gradient(circle, hsl(280 84% 60%), transparent)', filter: 'blur(60px)', animation: 'pulse 8s ease-in-out infinite reverse' }} />
        {particles.map(p => (
          <div key={p.id} className="absolute rounded-full bg-blue-500/20"
               style={{
                 left: `${p.x}%`, top: `${p.y}%`,
                 width: p.size, height: p.size,
                 animation: `pulse ${p.duration}s ease-in-out ${p.delay}s infinite`,
               }} />
        ))}
        {/* Grid overlay */}
        <div className="absolute inset-0" style={{
          backgroundImage: 'linear-gradient(hsl(217 33% 22% / 0.15) 1px, transparent 1px), linear-gradient(90deg, hsl(217 33% 22% / 0.15) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
      </div>

      {/* Login card */}
      <div className="relative z-10 w-full max-w-md px-4">
        <div className="glass-card p-8 shadow-2xl border-border/50"
             style={{ boxShadow: '0 25px 50px rgba(0,0,0,0.5), 0 0 0 1px hsl(217 33% 22%), inset 0 1px 0 hsl(217 91% 60% / 0.1)' }}>

          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center relative"
                   style={{ background: 'linear-gradient(135deg, hsl(217 91% 60% / 0.2), hsl(280 84% 60% / 0.2))', border: '1px solid hsl(217 91% 60% / 0.3)' }}>
                <Shield className="w-8 h-8 text-blue-400" />
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-background"
                     style={{ boxShadow: '0 0 8px hsl(160 84% 39%)' }} />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-1">IT Infrastructure Monitor</h1>
            <p className="text-muted-foreground text-sm">Hệ thống quản trị & bảo mật doanh nghiệp</p>
            <div className="flex items-center justify-center gap-2 mt-3">
              <div className="status-dot active" />
              <span className="text-xs text-emerald-400">Hệ thống đang hoạt động</span>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-muted-foreground" htmlFor="username">
                Tên đăng nhập
              </label>
              <div className="relative">
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  placeholder="admin"
                  value={form.username}
                  onChange={(e) => setForm(f => ({ ...f, username: e.target.value }))}
                  className={cn(
                    'w-full px-4 py-3 rounded-lg text-sm font-mono',
                    'bg-secondary/50 border text-foreground placeholder:text-muted-foreground/50',
                    'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50',
                    'transition-all duration-200',
                    localError ? 'border-destructive/50' : 'border-border'
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-muted-foreground" htmlFor="password">
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                  className={cn(
                    'w-full px-4 py-3 pr-12 rounded-lg text-sm font-mono',
                    'bg-secondary/50 border text-foreground placeholder:text-muted-foreground/50',
                    'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50',
                    'transition-all duration-200',
                    localError ? 'border-destructive/50' : 'border-border'
                  )}
                />
                <button type="button" onClick={() => setShowPassword(s => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error */}
            {(localError || error) && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm animate-fade-in">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{localError || error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={cn(
                'w-full py-3 px-4 rounded-lg font-semibold text-sm transition-all duration-200',
                'flex items-center justify-center gap-2',
                loading
                  ? 'bg-primary/50 text-primary-foreground/50 cursor-not-allowed'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98]',
              )}
              style={{ boxShadow: loading ? 'none' : '0 0 20px hsl(217 91% 60% / 0.3)' }}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                  Đang xác thực...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Đăng nhập
                </>
              )}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 p-3 rounded-lg bg-secondary/30 border border-border/50">
            <p className="text-xs text-muted-foreground text-center font-mono">
              Demo: <span className="text-blue-400">admin</span> / <span className="text-blue-400">Admin@123</span>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          IT Infrastructure Monitor v1.0 — Enterprise Edition
        </p>
      </div>
    </div>
  );
}
