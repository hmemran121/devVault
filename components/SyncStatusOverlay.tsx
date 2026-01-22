import React from 'react';

interface SyncStatusOverlayProps {
    isSyncing: boolean;
}

export const SyncStatusOverlay: React.FC<SyncStatusOverlayProps> = ({ isSyncing }) => {
    if (!isSyncing) return null;

    return (
        <div className="fixed bottom-10 right-10 z-[200] animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-slate-900/90 backdrop-blur-md border border-blue-500/30 px-6 py-3 rounded-full shadow-[0_0_20px_rgba(59,130,246,0.2)] flex items-center gap-4">
                <div className="relative">
                    <div className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse" />
                    <div className="absolute inset-0 w-2.5 h-2.5 bg-blue-500 rounded-full animate-ping opacity-75" />
                </div>
                <span className="text-[9px] font-black uppercase tracking-[0.3em] text-blue-400">
                    Vault Synchronizing...
                </span>
            </div>
        </div>
    );
};
