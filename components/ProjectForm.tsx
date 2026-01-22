
import React, { useState, useEffect } from 'react';
import { Project, ProjectCategory, ProjectStatus } from '../types';
import { EyeIcon, EyeOffIcon } from './Icons';
import { EncryptionService } from '../services/encryptionService';

interface ProjectFormProps {
  onSave: (data: any) => void;
  onCancel: () => void;
  initialData?: Project;
  masterKey: CryptoKey;
}

export const ProjectForm: React.FC<ProjectFormProps> = ({ onSave, onCancel, initialData, masterKey }) => {
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    description: initialData?.description || '',
    category: initialData?.category || 'web' as ProjectCategory,
    status: initialData?.status || 'active' as ProjectStatus,
    tags: initialData?.tags.join(', ') || '',
    repoUrl: initialData?.locations?.repoUrl || '',
    liveUrl: initialData?.locations?.liveUrl || '',
  });

  const [credentials, setCredentials] = useState<any[]>(
    initialData?.credentials ? JSON.parse(JSON.stringify(initialData.credentials)) : [{ id: crypto.randomUUID(), label: '', value: '', type: 'api_key', isEncrypted: false }]
  );

  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});
  const [isDecrypting, setIsDecrypting] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleSecretVisibility = async (id: string, cred: any) => {
    if (visibleSecrets[id]) {
      setVisibleSecrets(prev => ({ ...prev, [id]: false }));
      return;
    }

    if (cred.isEncrypted) {
      setIsDecrypting(prev => ({ ...prev, [id]: true }));
      try {
        const decryptedVal = await EncryptionService.decrypt(cred.value, masterKey);
        if (decryptedVal !== "DECRYPTION_ERROR") {
          setCredentials(prev => prev.map(c => c.id === id ? { ...c, value: decryptedVal, isEncrypted: false } : c));
          setVisibleSecrets(prev => ({ ...prev, [id]: true }));
        } else {
          alert("Decryption Alert: Check master key integrity.");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsDecrypting(prev => ({ ...prev, [id]: false }));
      }
    } else {
      setVisibleSecrets(prev => ({ ...prev, [id]: true }));
    }
  };

  const handleAddCred = () => {
    setCredentials([...credentials, { id: crypto.randomUUID(), label: '', value: '', type: 'api_key', isEncrypted: false }]);
  };

  const handleCredChange = (id: string, field: string, val: string) => {
    setCredentials(credentials.map(c => c.id === id ? { ...c, [field]: val, isEncrypted: field === 'value' ? false : c.isEncrypted } : c));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    // Clean data for saving
    const payload = {
      name: formData.name,
      description: formData.description,
      category: formData.category,
      status: formData.status,
      tags: formData.tags.split(',').map(t => t.trim()).filter(t => t),
      locations: {
        repoUrl: formData.repoUrl,
        liveUrl: formData.liveUrl
      },
      credentials: credentials.filter(c => c.label && (c.value || c.isEncrypted)),
      notes: initialData?.notes || ''
    };

    onSave(payload);
  };

  const labelClasses = "block mb-2 text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1";
  const inputClasses = "w-full glass-input rounded-2xl p-4 text-slate-200 text-sm focus:border-blue-500 transition-all";

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="glass-card rounded-[3rem] w-full max-w-4xl p-12 shadow-2xl animate-in zoom-in-95 duration-300 relative border border-slate-800/40">
        <div className="flex justify-between items-center mb-10">
          <h2 className="text-3xl font-black text-white tracking-tight">{initialData ? 'Update Memory' : 'New Archive'}</h2>
          <button onClick={onCancel} className="p-3 text-slate-500 hover:text-white transition-colors bg-slate-900/50 rounded-xl">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M6 18L18 6M6 6l12 12" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-6">
              <div className="col-span-2">
                <label className={labelClasses}>Project Identity</label>
                <input required className={inputClasses} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Archive Title" />
              </div>
              <div>
                <label className={labelClasses}>Sector</label>
                <select className={inputClasses} value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as any})}>
                  <option value="web">Web</option>
                  <option value="mobile">Mobile</option>
                  <option value="backend">Backend</option>
                  <option value="script">Script</option>
                  <option value="research">Research</option>
                </select>
              </div>
              <div>
                <label className={labelClasses}>Status</label>
                <select className={inputClasses} value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as any})}>
                  <option value="active">Active</option>
                  <option value="archived">Archived</option>
                  <option value="paused">Paused</option>
                  <option value="on-hold">On Hold</option>
                </select>
              </div>
            </div>

            <div>
              <label className={labelClasses}>Memory Overview</label>
              <textarea className={`${inputClasses} h-40 resize-none`} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Operational details..." />
            </div>
            
            <div>
              <label className={labelClasses}>Metadata Tags</label>
              <input className={inputClasses} value={formData.tags} onChange={e => setFormData({...formData, tags: e.target.value})} placeholder="e.g. react, security, prod" />
            </div>
          </div>

          <div className="space-y-8">
            <div className="space-y-4">
              <label className={labelClasses}>Network Coordinates</label>
              <input className={inputClasses} value={formData.repoUrl} onChange={e => setFormData({...formData, repoUrl: e.target.value})} placeholder="Git Repository Source" />
              <input className={inputClasses} value={formData.liveUrl} onChange={e => setFormData({...formData, liveUrl: e.target.value})} placeholder="Deployment URL" />
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <label className={labelClasses}>Security Fragments</label>
                <button type="button" onClick={handleAddCred} className="text-[10px] font-black uppercase text-blue-500 hover:text-blue-400">+ New Fragment</button>
              </div>
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-4 custom-scroll">
                {credentials.map((cred) => (
                  <div key={cred.id} className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800/40 space-y-4">
                    <div className="flex justify-between items-center">
                      <input 
                        className="bg-transparent text-[10px] font-black uppercase tracking-widest text-slate-500 outline-none w-full focus:text-slate-300" 
                        placeholder="IDENTIFIER" 
                        value={cred.label} 
                        onChange={e => handleCredChange(cred.id, 'label', e.target.value)} 
                      />
                      <button type="button" onClick={() => setCredentials(credentials.filter(c => c.id !== cred.id))} className="text-slate-700 hover:text-red-500 transition-colors">&times;</button>
                    </div>
                    <div className="relative">
                      <input 
                        type={visibleSecrets[cred.id] ? "text" : "password"} 
                        className="w-full bg-black/40 border border-slate-800/50 rounded-xl p-3 pr-12 text-sm font-mono text-slate-300" 
                        placeholder="Secret Value" 
                        value={cred.isEncrypted && !visibleSecrets[cred.id] ? '••••••••••••' : cred.value} 
                        readOnly={cred.isEncrypted && !visibleSecrets[cred.id]}
                        onChange={e => handleCredChange(cred.id, 'value', e.target.value)} 
                      />
                      <button 
                        type="button"
                        onClick={() => toggleSecretVisibility(cred.id, cred)}
                        className={`absolute right-4 top-3 transition-colors ${visibleSecrets[cred.id] ? 'text-blue-500' : 'text-slate-600 hover:text-white'}`}
                      >
                        {isDecrypting[cred.id] ? (
                          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          visibleSecrets[cred.id] ? <EyeOffIcon /> : <EyeIcon />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
                {credentials.length === 0 && <p className="text-center text-slate-600 text-[10px] font-black uppercase py-8 border-2 border-dashed border-slate-800/40 rounded-2xl">No fragments stored</p>}
              </div>
            </div>
          </div>

          <div className="md:col-span-2 flex justify-end gap-6 mt-10 pt-10 border-t border-slate-800/30">
            <button type="button" onClick={onCancel} className="px-10 py-4 rounded-2xl font-black text-[10px] uppercase text-slate-500 hover:bg-slate-900/50 transition-all">Cancel</button>
            <button type="submit" className="px-12 py-4 rounded-2xl font-black text-[10px] uppercase bg-blue-600 text-white hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 flex items-center gap-3">
              {isSubmitting ? <><div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Syncing...</> : 'Commit to Vault'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
