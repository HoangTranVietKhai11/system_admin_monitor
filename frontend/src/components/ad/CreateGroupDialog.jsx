import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adApi } from '../../services/api';
import { X, Users, Loader2, CheckCircle2, Info, Shield } from 'lucide-react';
import { cn } from '../../lib/utils';

export default function CreateGroupDialog({ open, onClose, parentPath }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Security');
  const [scope, setScope] = useState('Global');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data) => adApi.createGroup(data),
    onSuccess: () => {
      setSuccess(true);
      queryClient.invalidateQueries(['ad', 'groups']);
      setTimeout(() => {
        setSuccess(false);
        setName('');
        onClose();
      }, 1500);
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Failed to create group');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError('');
    mutation.mutate({ 
      name: name.trim(), 
      path: parentPath,
      category,
      scope
    });
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative z-10 w-full max-w-md glass-card p-6 shadow-2xl animate-slide-in"
        style={{ boxShadow: '0 25px 60px rgba(0,0,0,0.5), 0 0 0 1px hsl(217 33% 22%)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center">
              <Users className="w-5 h-5 text-purple-400" />
            </div>
            <h2 className="font-bold text-white text-lg">Create Security Group</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-muted-foreground hover:text-white hover:bg-white/5 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="py-10 flex flex-col items-center gap-3 text-emerald-400 text-center">
            <CheckCircle2 className="w-12 h-12 mb-2" style={{ filter: 'drop-shadow(0 0 12px hsl(160 84% 39%))' }} />
            <p className="font-semibold text-lg">Group Created Successfully!</p>
            <p className="text-xs text-muted-foreground">The security group is now active in Active Directory.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-2 uppercase tracking-widest">Target Path (OU)</label>
              <div className="p-3 bg-black/20 border border-border/50 rounded-lg text-[10px] font-mono text-muted-foreground break-all leading-relaxed">
                {parentPath || 'Select an OU from the Explorer first'}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-2 uppercase tracking-widest">Group Name *</label>
              <input
                type="text"
                autoFocus
                placeholder="e.g. Vietnam_Sales_Dept, IT_Admins"
                className="w-full px-4 py-2.5 bg-secondary/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 text-white text-sm"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2 uppercase tracking-widest">Category</label>
                <select 
                  className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-lg text-white text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  <option value="Security">Security</option>
                  <option value="Distribution">Distribution</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2 uppercase tracking-widest">Scope</label>
                <select 
                  className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-lg text-white text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                  value={scope}
                  onChange={e => setScope(e.target.value)}
                >
                  <option value="Global">Global</option>
                  <option value="DomainLocal">Domain Local</option>
                  <option value="Universal">Universal</option>
                </select>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button 
                type="button" 
                onClick={onClose}
                className="flex-1 py-3 rounded-lg text-sm text-muted-foreground bg-secondary hover:bg-accent transition-all"
              >
                Cancel
              </button>
              <button 
                type="submit"
                disabled={mutation.isPending || !name.trim() || !parentPath}
                className="flex-2 py-3 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {mutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</> : <><Shield className="w-4 h-4" /> Create Group</>}
              </button>
            </div>

            {!parentPath && (
              <div className="flex gap-2 p-3 bg-orange-500/5 border border-orange-500/20 rounded-lg text-[10px] text-orange-300 leading-relaxed">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <p>Please select a <strong>target OU</strong> in the explorer before creating a group. This ensures the group is placed correctly.</p>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
