import React from 'react';
import { TrashIcon } from './Icons';

interface DeleteConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    projectName: string;
    isDeleting: boolean;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    projectName,
    isDeleting,
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-300">
            <div
                className="max-w-md w-full glass-card p-10 rounded-[3rem] border border-red-500/20 shadow-2xl shadow-red-500/10 animate-in zoom-in-95 duration-300"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="w-20 h-20 bg-red-500/10 rounded-[2rem] flex items-center justify-center mx-auto mb-8 border border-red-500/20">
                    <div className="text-red-500 scale-150">
                        <TrashIcon />
                    </div>
                </div>

                <h2 className="text-2xl font-black text-white text-center mb-4 tracking-tight">Purge Confirmation</h2>
                <p className="text-slate-400 text-center mb-8 leading-relaxed font-medium">
                    You are about to permanently wipe <span className="text-red-400 font-bold">"{projectName}"</span> from the high-security archives. This action is irreversible.
                </p>

                <div className="flex flex-col gap-4">
                    <button
                        onClick={onConfirm}
                        disabled={isDeleting}
                        className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-5 rounded-2xl transition-all shadow-lg shadow-red-600/30 uppercase tracking-widest text-[10px] flex items-center justify-center gap-3 disabled:opacity-50 active:scale-[0.98]"
                    >
                        {isDeleting ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                Initializing Purge...
                            </>
                        ) : (
                            'Confirm Purge'
                        )}
                    </button>

                    <button
                        onClick={onClose}
                        disabled={isDeleting}
                        className="w-full bg-slate-900/50 hover:bg-slate-800 text-slate-400 hover:text-white font-black py-5 rounded-2xl transition-all uppercase tracking-widest text-[10px] border border-slate-800 disabled:opacity-50"
                    >
                        Abort Protocol
                    </button>
                </div>

                <p className="mt-8 text-[9px] text-slate-600 text-center font-bold uppercase tracking-widest opacity-60">
                    Security Level: Authorization Required
                </p>
            </div>
        </div>
    );
};
