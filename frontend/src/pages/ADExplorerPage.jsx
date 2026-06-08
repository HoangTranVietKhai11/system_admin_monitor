import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adApi } from '../services/api';
import { 
  FolderTree, 
  Users, 
  ShieldCheck, 
  Search, 
  RefreshCw, 
  Info,
  Database,
  ShieldAlert,
  Plus,
  ChevronRight,
  Trash2,
  ShieldPlus
} from 'lucide-react';
import GroupManagementDialog from '../components/ad/GroupManagementDialog';
import CreateOUDialog from '../components/ad/CreateOUDialog';
import CreateGroupDialog from '../components/ad/CreateGroupDialog';
import CreateGPODialog from '../components/ad/CreateGPODialog';

export default function ADExplorerPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('ous');
  const [searchTerm, setSearchTerm] = useState('');

  // Queries
  const { data: ousData, isLoading: loadingOUs, refetch: refetchOUs } = useQuery({
    queryKey: ['ad', 'ous'],
    queryFn: adApi.getOUs,
    enabled: activeTab === 'ous'
  });

  const { data: groupsData, isLoading: loadingGroups, refetch: refetchGroups } = useQuery({
    queryKey: ['ad', 'groups'],
    queryFn: adApi.getGroups,
    enabled: activeTab === 'groups'
  });

  const { data: gposData, isLoading: loadingGPOs, refetch: refetchGPOs } = useQuery({
    queryKey: ['ad-gpos'],
    queryFn: () => adApi.getGPOs(),
  });

  const [selectedItem, setSelectedItem] = useState(null);

  const currentData = activeTab === 'ous' ? ousData?.data?.data?.ous : 
                    activeTab === 'groups' ? groupsData?.data?.data?.groups : 
                    gposData?.data?.data?.gpos;
  
  const isLoading = activeTab === 'ous' ? loadingOUs : 
                    activeTab === 'groups' ? loadingGroups : 
                    loadingGPOs;

  const filteredData = currentData?.filter(item => {
    const searchStr = (item.Name || item.DisplayName || '').toLowerCase();
    return searchStr.includes(searchTerm.toLowerCase());
  }) || [];

  const handleRefresh = () => {
    if (activeTab === 'ous') refetchOUs();
    if (activeTab === 'groups') refetchGroups();
    if (activeTab === 'gpos') refetchGPOs();
  };

  // Mutations
  const deleteOUMutation = useMutation({
    mutationFn: (dn) => adApi.deleteOU(dn),
    onSuccess: () => {
      refetchOUs();
      setSelectedItem(null);
      queryClient.invalidateQueries(['ad', 'ous']);
    }
  });

  const deleteGroupMutation = useMutation({
    mutationFn: (dn) => adApi.deleteGroup(dn),
    onSuccess: () => {
      refetchGroups();
      setSelectedItem(null);
      queryClient.invalidateQueries(['ad', 'groups']);
    }
  });

  const linkGPOMutation = useMutation({
    mutationFn: ({ gpoName, targetDN }) => adApi.linkGPO(gpoName, targetDN),
    onSuccess: () => {
      refetchOUs();
      queryClient.invalidateQueries(['ad', 'ous']);
      // Update selected item if it's the one we just modified
      if (selectedItem) {
        setSelectedItem(prev => ({
          ...prev,
          LinkedGPOs: [...(prev.LinkedGPOs || []), 'Refreshing...']
        }));
      }
    }
  });

  const unlinkGPOMutation = useMutation({
    mutationFn: ({ gpoName, targetDN }) => adApi.unlinkGPO(gpoName, targetDN),
    onSuccess: () => {
      refetchOUs();
      queryClient.invalidateQueries(['ad', 'ous']);
      if (selectedItem) {
        setSelectedItem(prev => ({
          ...prev,
          LinkedGPOs: prev.LinkedGPOs?.filter(g => g !== 'Refreshing...')
        }));
      }
    }
  });

  const getGPOName = (guid) => {
    const gpo = gposData?.data?.data?.gpos?.find(g => g.Guid === guid);
    return gpo ? gpo.DisplayName : guid;
  };

  const [linkGPOSelection, setLinkGPOSelection] = useState('');
  const [isCreateOUOpen, setIsCreateOUOpen] = useState(false);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isCreateGPOOpen, setIsCreateGPOOpen] = useState(false);

  const createGPOMutation = useMutation({
    mutationFn: (name) => adApi.createGPO(name),
    onSuccess: () => {
      refetchGPOs();
      setIsCreateGPOOpen(false);
      queryClient.invalidateQueries(['ad', 'gpos']);
    }
  });

  const deleteGPOMutation = useMutation({
    mutationFn: (guid) => adApi.deleteGPO(guid),
    onSuccess: () => {
      refetchGPOs();
      queryClient.invalidateQueries(['ad', 'gpos']);
    }
  });

  const handleLinkGPO = () => {
    if (!linkGPOSelection || !selectedItem) return;
    linkGPOMutation.mutate({ gpoName: linkGPOSelection, targetDN: selectedItem.DistinguishedName });
    setLinkGPOSelection('');
  };

  const handleUnlinkGPO = (guid) => {
    const gpoName = getGPOName(guid);
    if (window.confirm(`Are you sure you want to unlink GPO "${gpoName}" from this OU?`)) {
      unlinkGPOMutation.mutate({ gpoName, targetDN: selectedItem.DistinguishedName });
    }
  };

  const availableGPOs = gposData?.data?.data?.gpos || [];

  const ous = ousData?.data?.data?.ous || [];
  const systemOUs = ous.filter(o => o.Category === 'System');
  const userOUs = ous.filter(o => o.Category === 'User');

  const [isManageGroupOpen, setIsManageGroupOpen] = useState(false);
  const [targetGroup, setTargetGroup] = useState(null);

  const renderOUTable = (data, title) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-4">
        <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
          {title === 'User Managed' ? <FolderTree className="w-4 h-4 text-primary" /> : <Database className="w-4 h-4 text-orange-400" />}
          {title} ({data.length})
        </h3>
        {title === 'User Managed' && (
          <button 
            onClick={() => setIsCreateOUOpen(true)}
            className="text-xs px-2 py-1 bg-primary/10 text-primary hover:bg-primary/20 rounded border border-primary/30 transition-all flex items-center gap-1.5"
          >
            <Plus className="w-3 h-3" /> New OU
          </button>
        )}
      </div>
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-secondary/30 border-b border-border">
                <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Name</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Distinguished Name</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground text-center">GPOs</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {data.map((item, idx) => (
                <tr 
                  key={idx} 
                  onClick={() => setSelectedItem(item)}
                  className={`table-row-hover group cursor-pointer ${
                    selectedItem?.DistinguishedName === item.DistinguishedName ? 'bg-primary/5 border-l-2 border-primary' : ''
                  }`}
                >
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <FolderTree className={`w-4 h-4 ${title === 'System' ? 'text-orange-400/60' : 'text-primary'}`} />
                      <div className="text-sm font-medium text-white">{item.Name}</div>
                    </div>
                  </td>
                  <td className="px-6 py-3">
                    <div className="text-[10px] text-muted-foreground font-mono max-w-sm truncate" title={item.DistinguishedName}>
                      {item.DistinguishedName}
                    </div>
                  </td>
                  <td className="px-6 py-3 text-center">
                    {item.LinkedGPOs?.length > 0 && (
                      <span className="bg-primary/20 text-primary text-[10px] font-bold px-1.5 py-0.5 rounded">
                        {item.LinkedGPOs.length}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-right">
                    {title === 'User Managed' && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(`Are you sure you want to delete OU "${item.Name}"? This action cannot be undone.`)) {
                            deleteOUMutation.mutate(item.DistinguishedName);
                          }
                        }}
                        className="p-1.5 rounded-md text-red-400 hover:bg-red-500/15 transition-all opacity-0 group-hover:opacity-100"
                        title="Delete OU"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 flex gap-6">
      <div className="flex-1 space-y-6 min-w-0">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">AD Explorer</h1>
            <p className="text-muted-foreground mt-1">Explore and manage Active Directory objects: OUs, Groups, and Policies.</p>
          </div>
          <div className="flex items-center gap-3">
            {activeTab === 'policies' && (
              <button 
                onClick={() => setIsCreateGPOOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-md border border-primary/30 transition-all font-medium"
              >
                <Plus className="w-4 h-4" />
                New Policy
              </button>
            )}
            <button 
              onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary/80 text-white rounded-md transition-all border border-border"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh Data
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border gap-6">
          <TabButton 
            active={activeTab === 'ous'} 
            onClick={() => { setActiveTab('ous'); setSelectedItem(null); }} 
            icon={<FolderTree className="w-4 h-4" />}
            label="Organizational Units"
            count={ousData?.data?.data?.total}
          />
          <TabButton 
            active={activeTab === 'groups'} 
            onClick={() => { setActiveTab('groups'); setSelectedItem(null); }} 
            icon={<Users className="w-4 h-4" />}
            label="Security Groups"
            count={groupsData?.data?.data?.total}
          />
          <TabButton 
            active={activeTab === 'gpos'} 
            onClick={() => { setActiveTab('gpos'); setSelectedItem(null); }} 
            icon={<ShieldCheck className="w-4 h-4" />}
            label="Group Policies"
            count={gposData?.data?.data?.total}
          />
        </div>

        {/* Search & Stats */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder={`Search ${activeTab === 'gpos' ? 'Policies' : activeTab === 'ous' ? 'OUs' : 'Groups'}...`}
                className="w-full pl-10 pr-4 py-2 bg-card/50 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50 text-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            {activeTab === 'groups' && (
              <button 
                onClick={() => setIsCreateGroupOpen(true)}
                className="px-3 py-2 bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30 rounded-md transition-all flex items-center gap-2 whitespace-nowrap text-sm font-medium"
              >
                <ShieldPlus className="w-4 h-4" /> New Group
              </button>
            )}
          </div>
          <div className="text-sm text-muted-foreground">
            Showing {filteredData.length} of {currentData?.length || 0} objects
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center glass-card">
            <RefreshCw className="w-10 h-10 text-primary animate-spin mb-4" />
            <p className="text-muted-foreground animate-pulse">Querying Active Directory via Micro-Agent...</p>
          </div>
        ) : activeTab === 'ous' ? (
          <div className="space-y-8">
            {renderOUTable(userOUs.filter(o => o.Name.toLowerCase().includes(searchTerm.toLowerCase())), 'User Managed')}
            {renderOUTable(systemOUs.filter(o => o.Name.toLowerCase().includes(searchTerm.toLowerCase())), 'System')}
          </div>
        ) : (
          <div className="glass-card overflow-hidden">
            {filteredData.length === 0 ? (
              <div className="py-20 flex flex-col items-center justify-center text-center">
                <Database className="w-12 h-12 text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-medium text-white">No objects found</h3>
                <p className="text-muted-foreground max-w-xs mx-auto">Try adjusting your search or refresh the data from AD.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-secondary/50 border-b border-border">
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</th>
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Details</th>
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Path/DN</th>
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {filteredData.map((item, idx) => (
                      <tr 
                        key={idx} 
                        onClick={() => setSelectedItem(item)}
                        className={`table-row-hover group cursor-pointer ${
                          selectedItem?.DistinguishedName === item.DistinguishedName ? 'bg-primary/5 border-l-2 border-primary' : ''
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-md ${
                              activeTab === 'groups' ? 'bg-purple-500/10 text-purple-400' :
                              'bg-emerald-500/10 text-emerald-400'
                            }`}>
                              {activeTab === 'groups' ? <Users className="w-4 h-4" /> :
                               <ShieldCheck className="w-4 h-4" />}
                            </div>
                            <div>
                              <div className="text-sm font-medium text-white">{item.Name || item.DisplayName}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {activeTab === 'groups' ? (
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                item.Category === 'Security' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                              }`}>
                                {item.Category}
                              </span>
                              <span className="text-xs text-muted-foreground">{item.MembersCount} members</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                item.Status === 'Enabled' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                              }`}>
                                {item.Status}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-[10px] text-muted-foreground font-mono max-w-md truncate" title={item.DistinguishedName}>
                            {item.DistinguishedName || 'Policy Container'}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {activeTab === 'groups' && (
                              <>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); setTargetGroup(item); setIsManageGroupOpen(true); }}
                                  className="p-1.5 rounded-md text-primary hover:bg-primary/10 transition-colors border border-primary/20"
                                  title="Manage Members"
                                >
                                  <Users className="w-3.5 h-3.5" />
                                </button>
                                <button 
                                  onClick={(e) => { 
                                    e.stopPropagation(); 
                                    if (window.confirm(`Are you sure you want to delete group "${item.Name}"?`)) {
                                      deleteGroupMutation.mutate(item.DistinguishedName);
                                    }
                                  }}
                                  className="p-1.5 rounded-md text-red-400 hover:bg-red-500/15 transition-all opacity-0 group-hover:opacity-100"
                                  title="Delete Group"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            {activeTab === 'policies' && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (window.confirm(`Are you sure you want to delete GPO "${item.DisplayName}"?`)) {
                                    deleteGPOMutation.mutate(item.Guid);
                                  }
                                }}
                                className="p-1.5 rounded-md text-red-400 hover:bg-red-500/15 transition-all opacity-0 group-hover:opacity-100"
                                title="Delete GPO"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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
        )}

        {/* Security Tip */}
        <div className="p-4 bg-blue-500/5 border border-blue-500/20 rounded-lg flex items-start gap-4">
          <ShieldAlert className="w-5 h-5 text-blue-400 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-300">Administrator Tip</h4>
            <p className="text-xs text-blue-200/70 mt-1">
              Organizational Units (OUs) provide the structure for applying Group Policies (GPOs). 
              Changes to Security Groups are audited and logged in the Security events dashboard.
            </p>
          </div>
        </div>
      </div>

      {/* Side Panel for OU Details */}
      {selectedItem && activeTab === 'ous' && (
        <div className="w-96 glass-card p-6 space-y-6 animate-slide-in-right h-fit sticky top-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-3 text-blue-400">
              <FolderTree className="w-5 h-5" />
              <h3 className="font-bold text-lg text-white">OU Details</h3>
            </div>
            <button 
              onClick={() => setSelectedItem(null)} 
              className="p-1 hover:bg-white/5 rounded-md transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-muted-foreground rotate-45" />
            </button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">OU Name</label>
              <p className="text-sm font-medium text-white mt-1">{selectedItem.Name}</p>
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Distinguished Name</label>
              <p className="text-[10px] text-muted-foreground font-mono mt-1 break-all bg-black/20 p-2 rounded border border-border/30 leading-relaxed">
                {selectedItem.DistinguishedName}
              </p>
            </div>

            <div className="pt-4 border-t border-border">
              <div className="flex items-center justify-between mb-3">
                <label className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Applied Group Policies</label>
                <span className="bg-primary/20 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {selectedItem.LinkedGPOs?.length || 0}
                </span>
              </div>

              {/* Link New GPO UI */}
              <div className="mb-4 flex gap-2">
                <select 
                  className="flex-1 bg-black/20 border border-border/50 rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-primary/50"
                  value={linkGPOSelection}
                  onChange={(e) => setLinkGPOSelection(e.target.value)}
                >
                  <option value="">Select GPO to Link...</option>
                  {availableGPOs.map(gpo => (
                    <option key={gpo.Guid} value={gpo.DisplayName}>{gpo.DisplayName}</option>
                  ))}
                </select>
                <button 
                  onClick={handleLinkGPO}
                  disabled={!linkGPOSelection || linkGPOMutation.isLoading}
                  className="p-1.5 bg-primary/10 text-primary border border-primary/30 rounded hover:bg-primary/20 transition-all disabled:opacity-50"
                >
                  <Plus className={`w-3.5 h-3.5 ${linkGPOMutation.isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="space-y-2">
                {selectedItem.LinkedGPOs?.length > 0 ? (
                  selectedItem.LinkedGPOs.map((guid, i) => (
                    <div key={i} className="p-3 rounded-lg bg-white/5 border border-border/50 flex items-center gap-3 group hover:border-primary/50 transition-colors">
                      <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-white truncate">{getGPOName(guid)}</div>
                        <div className="text-[9px] text-muted-foreground font-mono truncate">{guid}</div>
                      </div>
                      <button 
                        onClick={() => handleUnlinkGPO(guid)}
                        className="p-1 text-red-400 opacity-0 group-hover:opacity-100 hover:bg-red-500/10 rounded transition-all"
                        title="Unlink Policy"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 bg-black/10 rounded-lg border border-dashed border-border/50">
                    <ShieldCheck className="w-8 h-8 text-muted-foreground/20 mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground italic">No direct policies linked</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
             <div className="flex gap-2 text-primary">
               <Info className="w-4 h-4 shrink-0" />
               <p className="text-[10px] text-primary/80 leading-relaxed">
                 Active Directory inherits policies from parent containers. This list shows only policies linked <strong>directly</strong> to this OU.
               </p>
             </div>
          </div>
        </div>
      )}

      {/* Dialogs */}
      <CreateOUDialog 
        open={isCreateOUOpen} 
        onClose={() => setIsCreateOUOpen(false)} 
        parentPath={selectedItem?.DistinguishedName || 'DC=example,DC=com'} // Fallback or root
      />

      <CreateGroupDialog 
        open={isCreateGroupOpen} 
        onClose={() => setIsCreateGroupOpen(false)} 
        parentPath={selectedItem?.DistinguishedName || ''} 
      />

      {targetGroup && (
        <GroupManagementDialog 
          open={isManageGroupOpen} 
          group={targetGroup} 
          onClose={() => { setIsManageGroupOpen(false); setTargetGroup(null); }} 
        />
      )}

      <CreateGPODialog
        isOpen={isCreateGPOOpen}
        onClose={() => setIsCreateGPOOpen(false)}
        onCreate={(name) => createGPOMutation.mutate(name)}
        isLoading={createGPOMutation.isLoading}
      />
    </div>
  );
}

function TabButton({ active, onClick, icon, label, count }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-2 px-1 py-4 border-b-2 transition-all ${
        active 
          ? 'border-primary text-primary font-medium' 
          : 'border-transparent text-muted-foreground hover:text-white'
      }`}
    >
      {icon}
      <span>{label}</span>
      {count !== undefined && (
        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
          active ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
        }`}>
          {count}
        </span>
      )}
    </button>
  );
}
