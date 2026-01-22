import React, { useState, useRef, useEffect } from 'react';
import { Project, Credential } from '../types';
import { EncryptionService } from '../services/encryptionService';
import { GeminiService } from '../services/geminiService';
import {
    CopyIcon,
    EyeIcon,
    EyeOffIcon,
    AudioIcon,
    WebIcon,
    MobileIcon,
    BackendIcon,
    ScriptIcon,
    ResearchIcon,
    BoxIcon,
    PlusIcon
} from './Icons';

interface ProjectDetailsModalProps {
    project: Project | null;
    isOpen: boolean;
    onClose: () => void;
    masterKey: CryptoKey;
    onEdit: () => void;
    onDelete: () => void;
}

type TabType = 'summary' | 'fragments' | 'notes' | 'tags';

export const ProjectDetailsModal: React.FC<ProjectDetailsModalProps> = ({
    project,
    isOpen,
    onClose,
    masterKey,
    onEdit,
    onDelete
}) => {
    const [activeTab, setActiveTab] = useState<TabType>('fragments');
    const [revealedCreds, setRevealedCreds] = useState<Record<string, string>>({});
    const [loadingCreds, setLoadingCreds] = useState<Record<string, boolean>>({});
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isError, setIsError] = useState<Record<string, boolean>>({});

    const timers = useRef<Record<string, number>>({});

    useEffect(() => {
        return () => {
            Object.values(timers.current).forEach((timer: any) => {
                if (timer) clearTimeout(timer);
            });
        };
    }, []);

    if (!isOpen || !project) return null;

    const maskCredential = (id: string) => {
        if (timers.current[id]) {
            clearTimeout(timers.current[id]);
            delete timers.current[id];
        }
        setRevealedCreds(prev => {
            const next = { ...prev };
            delete next[id];
            return next;
        });
        setIsError(prev => ({ ...prev, [id]: false }));
    };

    const toggleReveal = async (cred: Credential) => {
        if (revealedCreds[cred.id]) {
            maskCredential(cred.id);
            return;
        }

        setLoadingCreds(prev => ({ ...prev, [cred.id]: true }));
        setIsError(prev => ({ ...prev, [cred.id]: false }));
        try {
            const decrypted = await EncryptionService.decrypt(cred.value, masterKey);

            if (decrypted === "DECRYPTION_ERROR_KEY_MISMATCH") {
                setIsError(prev => ({ ...prev, [cred.id]: true }));
                return;
            }

            setRevealedCreds(prev => ({ ...prev, [cred.id]: decrypted }));
            timers.current[cred.id] = window.setTimeout(() => maskCredential(cred.id), 60000);
        } catch (e) {
            setIsError(prev => ({ ...prev, [cred.id]: true }));
        } finally {
            setLoadingCreds(prev => ({ ...prev, [cred.id]: false }));
        }
    };

    const handleCopy = async (cred: Credential) => {
        try {
            let val = revealedCreds[cred.id];
            if (!val) {
                val = await EncryptionService.decrypt(cred.value, masterKey);
                if (val === "DECRYPTION_ERROR_KEY_MISMATCH") throw new Error();
            }
            await navigator.clipboard.writeText(val);
            alert(`Fragment copied: ${cred.label}`);
        } catch (e) {
            alert("Encryption key mismatch.");
        }
    };

    const handleSpeakSummary = async () => {
        if (isSpeaking) return;
        setIsSpeaking(true);
        try {
            const gemini = new GeminiService();
            const text = `${project.name}. Sector: ${project.category}. Summary: ${project.description || 'No data.'}`;
            const audioBytes = await gemini.generateSpeech(text);
            const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const buffer = await GeminiService.decodeAudioData(audioBytes, audioCtx);
            const source = audioCtx.createBufferSource();
            source.buffer = buffer;
            source.connect(audioCtx.destination);
            source.onended = () => setIsSpeaking(false);
            source.start();
        } catch (e) {
            setIsSpeaking(false);
        }
    };

    const getCategoryIcon = (category: string) => {
        switch (category) {
            case 'web': return <WebIcon />;
            case 'mobile': return <MobileIcon />;
            case 'backend': return <BackendIcon />;
            case 'script': return <ScriptIcon />;
            case 'research': return <ResearchIcon />;
            default: return <BoxIcon />;
        }
    };

    const tabs: { id: TabType; label: string; icon: string }[] = [
        { id: 'fragments', label: 'Fragments', icon: '🔑' },
        { id: 'summary', label: 'Summary', icon: '📝' },
        { id: 'notes', label: 'Notes', icon: '📓' },
        { id: 'tags', label: 'Tags', icon: '🏷️' },
    ];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-300">
            <div
                className="max-w-4xl w-full h-[600px] glass-card rounded-[2rem] border border-blue-500/20 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="pt-10 pb-5 px-5 sm:pt-10 sm:pb-6 sm:px-8 border-b border-slate-800/40 bg-slate-900/40 relative">
                    <button
                        onClick={onClose}
                        className="absolute top-5 right-5 text-slate-500 hover:text-white transition-colors"
                    >
                        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>

                    <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                <span className={`text-[8px] font-black uppercase tracking-[0.2em] px-2.5 py-1 rounded-full border ${project.status === 'active'
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                    : 'bg-slate-800 text-slate-500 border-slate-700'
                                    }`}>
                                    {project.status}
                                </span>
                                <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-[0.2em] px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                    <span className="scale-75 origin-left">{getCategoryIcon(project.category)}</span>
                                    {project.category}
                                </span>
                            </div>
                            <h2 className="text-2xl font-black text-white tracking-tighter leading-none">
                                {project.name}
                            </h2>
                        </div>

                        <div className="flex gap-2">
                            <button
                                onClick={handleSpeakSummary}
                                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all duration-300 ${isSpeaking
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/40 animate-pulse'
                                    : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 border border-slate-700/50'
                                    }`}
                            >
                                <span className="scale-75"><AudioIcon /></span>
                            </button>
                            <button
                                onClick={() => { onEdit(); onClose(); }}
                                className="px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-black uppercase tracking-widest text-[8px] transition-all shadow-xl shadow-blue-600/20 active:scale-95"
                            >
                                Modify
                            </button>
                        </div>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="flex px-5 pt-2 bg-slate-900/20 border-b border-slate-800/40">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-4 py-3 text-[9px] font-black uppercase tracking-widest transition-all relative ${activeTab === tab.id ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'
                                }`}
                        >
                            <span className="flex items-center gap-2">
                                <span className="opacity-60">{tab.icon}</span>
                                {tab.label}
                            </span>
                            {activeTab === tab.id && (
                                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="flex-grow overflow-y-auto custom-scroll p-6">
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                        {activeTab === 'summary' && (
                            <div className="space-y-4">
                                <h4 className="text-[9px] font-black uppercase text-slate-600 tracking-[0.4em] mb-4 flex items-center gap-3">
                                    Intelligence Summary <div className="h-px flex-grow bg-slate-800/50" />
                                </h4>
                                <p className="text-slate-300 text-sm leading-relaxed font-medium italic bg-slate-900/30 p-5 rounded-2xl border border-slate-800/50">
                                    {project.description || "No intelligence metadata encoded for this archive."}
                                </p>
                            </div>
                        )}

                        {activeTab === 'fragments' && (
                            <div className="space-y-2">
                                <h4 className="text-[9px] font-black uppercase text-slate-600 tracking-[0.4em] mb-4 flex items-center gap-3">
                                    Security Fragments <div className="h-px flex-grow bg-slate-800/50" />
                                </h4>
                                {project.credentials?.map(c => (
                                    <div
                                        key={c.id}
                                        className={`group/cred relative overflow-hidden p-4 rounded-xl border transition-all duration-300 ${revealedCreds[c.id]
                                            ? 'bg-blue-600/10 border-blue-500/30'
                                            : isError[c.id]
                                                ? 'bg-red-500/10 border-red-500/30'
                                                : 'bg-slate-900/40 border-slate-800/60 hover:border-slate-700'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className={`text-[8px] font-black uppercase tracking-widest ${revealedCreds[c.id] ? 'text-blue-400' : isError[c.id] ? 'text-red-400' : 'text-slate-500'
                                                }`}>{c.label}</span>
                                            <div className="flex gap-1">
                                                <button
                                                    onClick={() => toggleReveal(c)}
                                                    className={`p-1 rounded-lg transition-all ${revealedCreds[c.id] ? 'bg-blue-500/20 text-blue-400' : 'text-slate-600 hover:text-white hover:bg-slate-800'
                                                        }`}
                                                >
                                                    <span className="scale-75">{revealedCreds[c.id] ? <EyeOffIcon /> : <EyeIcon />}</span>
                                                </button>
                                                <button
                                                    onClick={() => handleCopy(c)}
                                                    className="p-1 rounded-lg text-slate-600 hover:text-white hover:bg-slate-800 transition-all"
                                                >
                                                    <span className="scale-75"><CopyIcon /></span>
                                                </button>
                                            </div>
                                        </div>
                                        <div className="font-mono text-sm h-6 flex items-center px-0.5 tracking-tight">
                                            {loadingCreds[c.id] ? (
                                                <div className="flex gap-1">
                                                    <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                                    <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                                    <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce"></div>
                                                </div>
                                            ) : revealedCreds[c.id] ? (
                                                <span className="text-blue-400 font-bold break-all shrink">{revealedCreds[c.id]}</span>
                                            ) : isError[c.id] ? (
                                                <span className="text-red-500/60 text-[8px] font-black uppercase tracking-widest">Key Mismatch</span>
                                            ) : (
                                                <span className="text-slate-800 tracking-[0.4em] select-none text-base">••••••••••</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {(!project.credentials || project.credentials.length === 0) && (
                                    <div className="py-10 text-center bg-slate-950/30 rounded-xl border border-dashed border-slate-800">
                                        <p className="text-slate-600 font-bold uppercase tracking-widest text-[8px]">No security fragments detected.</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'notes' && (
                            <div className="space-y-4">
                                <h4 className="text-[9px] font-black uppercase text-slate-600 tracking-[0.4em] mb-4 flex items-center gap-3">
                                    Internal Tactical Notes <div className="h-px flex-grow bg-slate-800/50" />
                                </h4>
                                <div className="bg-slate-900/40 rounded-2xl border border-slate-800/50 p-6 text-slate-400 text-xs leading-relaxed whitespace-pre-wrap font-medium font-mono min-h-[150px]">
                                    {project.notes || "No supplemental tactical notes recorded for this sector."}
                                </div>
                            </div>
                        )}

                        {activeTab === 'tags' && (
                            <div className="space-y-6">
                                <h4 className="text-[9px] font-black uppercase text-slate-600 tracking-[0.4em] mb-4 flex items-center gap-3">
                                    Tactical Identifiers <div className="h-px flex-grow bg-slate-800/50" />
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                    {project.tags?.map(t => (
                                        <span key={t} className="px-4 py-2 bg-slate-900 rounded-xl border border-slate-800 text-[9px] font-black text-slate-400 uppercase tracking-widest hover:text-blue-400 hover:border-blue-500/30 transition-all cursor-default flex items-center gap-2">
                                            <span className="w-1 h-1 rounded-full bg-blue-500" />
                                            #{t}
                                        </span>
                                    ))}
                                    {(!project.tags || project.tags.length === 0) && (
                                        <p className="text-slate-600 italic text-[9px] uppercase font-black tracking-widest">No tags indexed.</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer info/Actions */}
                <div className="p-4 bg-slate-950/60 border-t border-slate-800/40 flex items-center justify-between">
                    <p className="text-[7px] font-black text-slate-700 uppercase tracking-[0.6em]">Conslidated Tactical View v0.0.1</p>
                    <button
                        onClick={() => { onDelete(); onClose(); }}
                        className="text-[8px] font-black text-red-500/60 hover:text-red-500 uppercase tracking-widest transition-colors flex items-center gap-2"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500/20" />
                        Purge Archive
                    </button>
                </div>
            </div>
        </div>
    );
};
