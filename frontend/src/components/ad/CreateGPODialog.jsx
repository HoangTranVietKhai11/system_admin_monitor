import React, { useState } from 'react';
import { X, ShieldPlus, AlertCircle } from 'lucide-react';

export default function CreateGPODialog({ isOpen, onClose, onCreate, isLoading }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('GPO name is required');
      return;
    }
    onCreate(name);
    setName('');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md glass-card p-6 shadow-2xl border-primary/20 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3 text-primary">
            <ShieldPlus className="w-6 h-6" />
            <h3 className="text-xl font-bold text-white">Create New GPO</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">
              Policy Name
            </label>
            <input
              autoFocus
              type="text"
              placeholder="e.g. Disable USB Storage"
              className="w-full bg-black/20 border border-border focus:border-primary/50 rounded-lg px-4 py-2.5 text-white placeholder:text-muted-foreground/30 focus:outline-none focus:ring-1 focus:ring-primary/50 transition-all"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
            />
            {error && (
              <div className="flex items-center gap-2 mt-2 text-red-400 text-xs animate-in slide-in-from-top-1">
                <AlertCircle className="w-3 h-3" />
                {error}
              </div>
            )}
          </div>

          <div className="bg-blue-500/5 border border-blue-500/10 rounded-lg p-3">
            <p className="text-[10px] text-blue-300 leading-relaxed italic">
              Note: Creating a GPO does not apply it to any OU. You must link it to an OU after creation to take effect.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-white hover:bg-white/5 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !name.trim()}
              className="px-6 py-2 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/20"
            >
              {isLoading ? 'Creating...' : 'Create Policy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
