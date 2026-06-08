import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adApi, usersApi } from '../../services/api';
import { X, Users, UserPlus, UserMinus, Loader2, Search, CheckCircle2, AlertCircle, Plus } from 'lucide-react';
import { cn } from '../../lib/utils';

export default function GroupManagementDialog({ open, group, onClose }) {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  
  const { data: membersData, isLoading, refetch } = useQuery({
    queryKey: ['ad', 'groups', group?.DistinguishedName, 'members'],
    queryFn: () => adApi.getGroupMembers(group.DistinguishedName),
    enabled: !!open && !!group,
  });

  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['users', 'search', userSearch],
    queryFn: () => usersApi.getAll({ search: userSearch, limit: 5 }),
    enabled: isAdding && userSearch.length > 1,
  });

  const members = membersData?.data?.data?.members || [];
  const filteredMembers = members.filter(m => 
    m.Name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.SamAccountName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addMutation = useMutation({
    mutationFn: (userDN) => adApi.addGroupMember(group.DistinguishedName, userDN),
    onSuccess: () => {
      refetch();
      setIsAdding(false);
      setUserSearch('');
      queryClient.invalidateQueries(['ad', 'groups']);
    }
  });

  const removeMutation = useMutation({
    mutationFn: (userDN) => adApi.removeGroupMember(group.DistinguishedName, userDN),
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries(['ad', 'groups']);
    }
  });

  if (!open || !group) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative z-10 w-full max-w-2xl glass-card p-6 shadow-2xl animate-slide-in"
        style={{ boxShadow: '0 25px 60px rgba(0,0,0,0.5), 0 0 0 1px hsl(217 33% 22%)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center">
              <Users className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="font-bold text-white text-lg">Manage Group Members</h2>
              <p className="text-xs text-muted-foreground font-mono truncate max-w-sm">{group.Name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-muted-foreground hover:text-white hover:bg-white/5 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Active Members ({members.length})</h3>
            <button 
              onClick={() => setIsAdding(!isAdding)}
              className={cn(
                "text-[10px] font-bold px-2 py-1 rounded transition-all flex items-center gap-1.5",
                isAdding ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-primary/10 text-primary border border-primary/20"
              )}
            >
              {isAdding ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              {isAdding ? 'Cancel' : 'Add Member'}
            </button>
          </div>

          {isAdding && (
            <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-3 animate-in fade-in slide-in-from-top-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                <input 
                  type="text" 
                  autoFocus
                  placeholder="Type to search users..."
                  className="w-full pl-10 pr-4 py-2 bg-black/20 border border-primary/30 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-white text-sm"
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                />
              </div>

              {isSearching ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-5 h-5 text-primary animate-spin" />
                </div>
              ) : userSearch.length > 1 && (
                <div className="space-y-1">
                  {searchResults?.data?.data?.users?.map((u) => (
                    <div 
                      key={u.SamAccountName}
                      className="flex items-center justify-between p-2 hover:bg-primary/10 rounded-lg transition-all group cursor-pointer border border-transparent hover:border-primary/20"
                      onClick={() => addMutation.mutate(u.DistinguishedName)}
                    >
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-white">{u.DisplayName}</span>
                        <span className="text-[10px] text-muted-foreground font-mono">{u.SamAccountName}</span>
                      </div>
                      <button 
                        className="p-1.5 rounded-md bg-primary/20 text-primary opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
                        disabled={addMutation.isPending}
                      >
                        {addMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  ))}
                  {searchResults?.data?.data?.users?.length === 0 && (
                    <div className="text-center py-4 text-xs text-muted-foreground italic">No users found matching "{userSearch}"</div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Filter members by name or username..."
              className="w-full pl-10 pr-4 py-2.5 bg-secondary/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 text-white text-sm"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="border border-border rounded-xl overflow-hidden bg-black/20">
            <div className="max-h-[300px] overflow-y-auto">
              {isLoading ? (
                <div className="py-20 flex flex-col items-center justify-center">
                  <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
                  <p className="text-xs text-muted-foreground">Fetching member list...</p>
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center text-center opacity-50">
                  <Users className="w-10 h-10 mb-3" />
                  <p className="text-sm">No members found</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-secondary/80 backdrop-blur-md z-10">
                    <tr className="border-b border-border">
                      <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Member</th>
                      <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Type</th>
                      <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/20">
                    {filteredMembers.map((m, idx) => (
                      <tr key={idx} className="hover:bg-white/5 transition-colors group">
                        <td className="px-4 py-3">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-white">{m.Name}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{m.SamAccountName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn(
                            "px-1.5 py-0.5 rounded text-[9px] font-bold uppercase",
                            m.objectClass === 'user' ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                          )}>
                            {m.objectClass}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button 
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to remove ${m.Name} from this group?`)) {
                                removeMutation.mutate(m.DistinguishedName);
                              }
                            }}
                            disabled={removeMutation.isPending}
                            className="p-1.5 rounded-md text-red-400 hover:bg-red-500/15 transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                          >
                            {removeMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserMinus className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <button 
            onClick={onClose}
            className="w-full py-2.5 rounded-lg text-sm text-muted-foreground bg-secondary hover:bg-accent transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
