import React, { useState, useEffect, useMemo } from 'react';
import { Project } from './types';
import { EncryptionService } from './services/encryptionService';
import { AIService } from './services/aiService';
import { ProjectForm } from './components/ProjectForm';
import { ProjectCard } from './components/ProjectCard';
import { ProjectDetailsModal } from './components/ProjectDetailsModal';
import { DeleteConfirmationModal } from './components/DeleteConfirmationModal';
import { PlusIcon } from './components/Icons';
import { supabase } from './services/supabase';
import { User } from '@supabase/supabase-js';
import { useProjects } from './hooks/useProjects';
import { SyncStatusOverlay } from './components/SyncStatusOverlay';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [masterKey, setMasterKey] = useState<CryptoKey | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'projects' | 'ai'>('dashboard');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [isVaultLocked, setIsVaultLocked] = useState(true);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unlockStatus, setUnlockStatus] = useState<'idle' | 'verifying' | 'error'>('idle');
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // Quantum Vault Synchronizer
  const {
    projects,
    isLoading: isLoadingProjects,
    isSyncing,
    deleteProject,
    saveProject,
    isDeleting: isDeletingProject,
    isSaving: isSavingProject
  } = useProjects(user?.id, !isVaultLocked);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        setUser(session?.user ?? null);
      } catch (err: any) {
        setErrorMsg("Security handshake failed. Verify connection.");
      } finally {
        setIsLoadingAuth(false);
      }
    };
    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session) {
        setMasterKey(null);
        setIsVaultLocked(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  // useProjects hook handles automatic fetching based on user and vault lock state

  // Manual fetch removed in favor of useProjects hook

  const handleUnlock = async (pwd: string) => {
    setUnlockStatus('verifying');
    try {
      const key = await EncryptionService.generateKey(pwd);

      const { data } = await supabase.from('projects').select('credentials').limit(1);
      if (data && data.length > 0 && data[0].credentials?.length > 0) {
        const testCred = data[0].credentials[0];
        const result = await EncryptionService.decrypt(testCred.value, key);
        if (result === "DECRYPTION_ERROR_KEY_MISMATCH") {
          console.warn("Derived key does not match existing records. Some data may be unreadable.");
        }
      }

      setMasterKey(key);
      setIsVaultLocked(false);
      setUnlockStatus('idle');
    } catch (e) {
      setUnlockStatus('error');
    }
  };

  const handleDeleteProject = async () => {
    if (!user || !deleteTarget) return;
    try {
      await deleteProject(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err: any) {
      alert("System Error: Failed to purge record. " + (err.message || "Check link."));
    }
  };

  const handleSaveProject = async (projectData: any) => {
    if (!user || !masterKey) return;

    try {
      const id = editingProject?.id || crypto.randomUUID();
      const encryptedCreds = await Promise.all(projectData.credentials.map(async (c: any) => {
        if (!c.isEncrypted) {
          return {
            ...c,
            value: await EncryptionService.encrypt(c.value, masterKey),
            isEncrypted: true
          };
        }
        return c;
      }));

      const now = Date.now();
      const payload = {
        id: id,
        user_id: user.id,
        name: projectData.name,
        description: projectData.description,
        category: projectData.category,
        status: projectData.status,
        tags: projectData.tags,
        locations: projectData.locations,
        credentials: encryptedCreds,
        notes: projectData.notes || '',
        created_at: editingProject?.createdAt || now,
        updated_at: now
      };

      await saveProject(payload);
      setIsFormOpen(false);
      setEditingProject(undefined);
    } catch (err: any) {
      alert("Sync Error: " + err.message);
    }
  };

  const filteredProjects = useMemo(() =>
    projects.filter(p =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.tags?.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
    ),
    [projects, searchQuery]
  );

  if (isLoadingAuth) return <div className="h-screen w-full flex items-center justify-center bg-slate-950 text-blue-500 font-black text-[10px] tracking-[0.4em] uppercase">Booting Vault...</div>;

  if (!user) return <AuthScreen />;

  if (isVaultLocked) return (
    <div className="h-screen w-full flex items-center justify-center p-6">
      <div className="max-w-md w-full glass-card p-12 rounded-[3.5rem] text-center shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="text-5xl mb-8">🔐</div>
        <h1 className="text-3xl font-black mb-2 text-white tracking-tight">Vault Entry</h1>
        <p className="text-slate-500 text-[10px] mb-10 uppercase tracking-widest font-black">Authorized Personnel Only</p>

        <form onSubmit={(e) => { e.preventDefault(); handleUnlock((e.target as any).pwd.value); }}>
          <input name="pwd" type="password" autoFocus required className={`w-full glass-input p-6 mb-6 text-center text-lg rounded-2xl ${unlockStatus === 'error' ? 'border-red-500/50' : ''}`} placeholder="Master Key" />

          <button
            disabled={unlockStatus === 'verifying'}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-2xl transition-all shadow-lg shadow-blue-600/30 uppercase tracking-widest text-[10px] disabled:opacity-50"
          >
            {unlockStatus === 'verifying' ? 'Verifying Gateway...' : 'Unlock Archives'}
          </button>

          <p className="mt-8 text-[9px] text-slate-600 font-bold uppercase leading-relaxed max-w-[250px] mx-auto">
            Note: Your data is secured locally. Forgeting this key renders archives unrecoverable.
          </p>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden relative">
      <aside className={`fixed inset-y-0 left-0 w-72 lg:relative lg:translate-x-0 z-50 transform transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} glass-card flex flex-col border-r border-slate-800/30`}>
        <div className="p-10 border-b border-slate-800/30 flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-black text-white shadow-xl shadow-blue-600/20">DV</div>
          <span className="font-black text-xl tracking-tighter">DevVault</span>
        </div>
        <nav className="flex-grow p-6 space-y-3">
          {['dashboard', 'projects', 'ai'].map(tab => (
            <button key={tab} onClick={() => { setActiveTab(tab as any); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all font-bold capitalize ${activeTab === tab ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800/40 hover:text-white'}`}>
              <span className="text-xl">{tab === 'dashboard' ? '📊' : tab === 'projects' ? '📁' : '🤖'}</span>
              <span className="tracking-tight">{tab}</span>
            </button>
          ))}
        </nav>
        <div className="p-8 border-t border-slate-800/30">
          <button onClick={() => supabase.auth.signOut()} className="w-full py-4 text-red-500 font-black text-[10px] uppercase tracking-widest hover:bg-red-500/10 rounded-xl transition-all">Terminate Link</button>
        </div>
      </aside>

      <div className="flex-grow flex flex-col min-w-0 bg-transparent">
        <header className="h-24 border-b border-slate-800/30 flex items-center justify-between px-10 glass-card !bg-transparent !border-x-0 !border-t-0">
          <div className="flex items-center gap-4 flex-grow">
            <button className="lg:hidden p-3 bg-slate-800/60 rounded-xl text-slate-300" onClick={() => setIsSidebarOpen(true)}>☰</button>
            <div className="relative max-w-lg w-full">
              <input type="text" placeholder="Filter memory archives..." className="w-full glass-input py-3.5 px-6 pl-12 rounded-2xl text-sm" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
              <span className="absolute left-4 top-4 opacity-30">🔍</span>
            </div>

            {/* View Toggle */}
            <div className="hidden sm:flex bg-slate-900/50 p-1.5 rounded-2xl border border-slate-800/50 ml-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2.5 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-slate-300'}`}
                title="Grid View"
              >
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2.5 rounded-xl transition-all ${viewMode === 'list' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-slate-300'}`}
                title="List View"
              >
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>
          <button onClick={() => { setEditingProject(undefined); setIsFormOpen(true); }} className="ml-6 bg-blue-600 hover:bg-blue-500 text-white px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-600/20 active:scale-95 transition-all flex items-center gap-3">
            <PlusIcon /> Commit New
          </button>
        </header>

        <main className="flex-grow overflow-y-auto p-10 custom-scroll">
          <div className="max-w-7xl mx-auto">
            {errorMsg && (
              <div className="mb-8 p-6 bg-red-500/10 border border-red-500/30 rounded-3xl text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center justify-between">
                <span>⚠️ {errorMsg}</span>
                <button onClick={() => window.location.reload()} className="px-6 py-2 bg-red-500 text-white rounded-xl">Re-Sync</button>
              </div>
            )}

            {activeTab === 'dashboard' && <DashboardView projects={projects} setActiveTab={setActiveTab} />}
            {activeTab === 'projects' && (
              <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8' : 'flex flex-col gap-4'} stagger-in`}>
                {filteredProjects.map(p => (
                  <ProjectCard
                    key={p.id}
                    project={p}
                    viewMode={viewMode}
                    onClick={() => setSelectedProject(p)}
                  />
                ))}
                {filteredProjects.length === 0 && (
                  <div className="col-span-full py-20 text-center">
                    <div className="text-6xl mb-6 opacity-20">📁</div>
                    <h3 className="text-xl font-bold text-slate-500">No project archives found</h3>
                    <p className="text-slate-600 mt-2">Try adjusting your filters or commit a new identity.</p>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'ai' && <AIAssistant projects={projects} />}
          </div>
        </main>

        <ProjectDetailsModal
          project={selectedProject}
          isOpen={!!selectedProject}
          onClose={() => setSelectedProject(null)}
          masterKey={masterKey!}
          onEdit={() => { setEditingProject(selectedProject!); setIsFormOpen(true); }}
          onDelete={() => setDeleteTarget(selectedProject)}
        />

        <DeleteConfirmationModal
          isOpen={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteProject}
          projectName={deleteTarget?.name || ''}
          isDeleting={isDeletingProject}
        />
        <SyncStatusOverlay isSyncing={isSyncing || isSavingProject || isDeletingProject} />
      </div>

      {isFormOpen && (
        <ProjectForm
          onSave={handleSaveProject}
          onCancel={() => { setIsFormOpen(false); setEditingProject(undefined); }}
          initialData={editingProject}
          masterKey={masterKey!}
        />
      )}
      {isSidebarOpen && <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)}></div>}
    </div>
  );
};

const DashboardView = ({ projects, setActiveTab }: { projects: Project[], setActiveTab: any }) => (
  <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <StatCard label="Total Nodes" value={projects.length} />
      <StatCard label="Active Status" value={projects.filter(p => p.status === 'active').length} color="emerald" />
      <StatCard label="Fragments" value={projects.reduce((acc, p) => acc + (p.credentials?.length || 0), 0)} />
    </div>
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
      <div className="glass-card p-10 rounded-[3rem]">
        <h3 className="font-black text-xl mb-8 tracking-tight">System Log</h3>
        <div className="space-y-4">
          {projects.slice(0, 5).map(p => (
            <div key={p.id} className="flex items-center justify-between p-5 bg-slate-900/40 rounded-2xl border border-slate-800/30">
              <span className="font-bold">{p.name}</span>
              <span className="text-[9px] uppercase font-black px-3 py-1 bg-slate-800 rounded-lg opacity-60">{p.status}</span>
            </div>
          ))}
          {projects.length === 0 && <p className="text-slate-600 text-center py-4 text-xs font-bold italic">No archives indexed.</p>}
        </div>
      </div>
      <div className="glass-card p-10 rounded-[3rem] flex flex-col justify-center items-center text-center">
        <div className="text-6xl mb-6">🤖</div>
        <h3 className="font-black text-2xl mb-3">Intelligence Core</h3>
        <p className="text-slate-500 text-sm mb-8 max-w-xs font-medium">Use Gemini 3 to analyze your development metadata.</p>
        <button onClick={() => setActiveTab('ai')} className="text-blue-500 font-black uppercase text-[10px] tracking-widest hover:text-blue-400">Launch Analysis →</button>
      </div>
    </div>
  </div>
);

const StatCard = ({ label, value, color = 'blue' }: { label: string, value: number, color?: string }) => (
  <div className="p-10 glass-card rounded-[3rem] group hover:border-blue-500/40 transition-all duration-500 relative overflow-hidden">
    <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full blur-3xl opacity-10 transition-opacity group-hover:opacity-20 ${color === 'emerald' ? 'bg-emerald-400' : 'bg-blue-500'}`} />
    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-4 transition-colors group-hover:text-slate-400">{label}</p>
    <div className="flex items-baseline gap-3">
      <p className={`text-7xl font-black tracking-tighter ${color === 'emerald' ? 'text-emerald-400' : 'text-blue-500'}`}>{value}</p>
      <div className={`w-2 h-2 rounded-full ${color === 'emerald' ? 'bg-emerald-400' : 'bg-blue-500'} animate-pulse`} />
    </div>
  </div>
);

const AIAssistant: React.FC<{ projects: Project[] }> = ({ projects }) => {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAsk = async () => {
    if (!query) return;
    setLoading(true);
    try {
      const ai = new AIService();
      setResponse(await ai.askVault(query, projects));
    } catch (e: any) { setResponse("Intelligence unit error. Link disrupted."); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-4xl mx-auto h-[650px] flex flex-col glass-card rounded-[3.5rem] overflow-hidden">
      <div className="p-10 border-b border-slate-800/30 bg-slate-900/40">
        <h2 className="font-black text-2xl tracking-tighter">AI Assistant Core</h2>
      </div>
      <div className="flex-grow p-12 overflow-y-auto custom-scroll space-y-6">
        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-4 bg-slate-800 rounded w-3/4"></div>
            <div className="h-4 bg-slate-800 rounded w-1/2"></div>
          </div>
        ) : (
          <div className="text-slate-300 text-lg leading-relaxed font-medium whitespace-pre-wrap">{response || "Awaiting metabolic query."}</div>
        )}
      </div>
      <div className="p-10 border-t border-slate-800/30 bg-slate-950/30">
        <div className="relative">
          <input type="text" className="w-full glass-input rounded-3xl py-6 px-8 pr-36 text-lg" placeholder="Ask about your archives..." value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAsk()} />
          <button onClick={handleAsk} disabled={loading || !query} className="absolute right-4 top-4 bottom-4 bg-blue-600 hover:bg-blue-500 text-white px-10 rounded-2xl font-black text-xs uppercase tracking-widest">Execute</button>
        </div>
      </div>
    </div>
  );
};

const AuthScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        alert("Registration complete. Syncing identity...");
      }
    } catch (err: any) { alert(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="h-screen w-full flex items-center justify-center p-6 bg-slate-950">
      <div className="max-w-md w-full glass-card p-16 rounded-[4rem] text-center shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-blue-600"></div>
        <div className="w-20 h-20 bg-blue-600 rounded-[2rem] flex items-center justify-center font-black text-3xl text-white mx-auto mb-10 shadow-xl shadow-blue-600/30">DV</div>
        <h1 className="text-4xl font-black mb-12 tracking-tighter text-white">Identity Scan</h1>
        <form onSubmit={handleAuth} className="space-y-6">
          <input type="email" required className="w-full glass-input p-6 text-center rounded-2xl" placeholder="Email Identifier" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" required className="w-full glass-input p-6 text-center rounded-2xl" placeholder="Gate Password" value={password} onChange={e => setPassword(e.target.value)} />
          <button disabled={loading} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-6 rounded-[2rem] transition-all uppercase tracking-widest text-xs active:scale-95">
            {loading ? "Verifying..." : (isLogin ? "Unlock Gate" : "Register ID")}
          </button>
        </form>
        <button onClick={() => setIsLogin(!isLogin)} className="mt-12 text-[10px] text-slate-500 font-black uppercase tracking-widest hover:text-blue-500">
          {isLogin ? "No ID Found? Request Access" : "Existing ID Detected? Switch to Gate"}
        </button>
      </div>
    </div>
  );
};

export default App;