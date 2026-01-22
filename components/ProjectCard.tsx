import React from 'react';
import { Project } from '../types';
import {
  WebIcon,
  MobileIcon,
  BackendIcon,
  ScriptIcon,
  ResearchIcon,
  BoxIcon,
  PlusIcon
} from './Icons';

interface ProjectCardProps {
  project: Project;
  onClick: () => void;
  viewMode: 'grid' | 'list';
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onClick, viewMode }) => {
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

  const fragmentCount = project.credentials?.length || 0;

  if (viewMode === 'list') {
    return (
      <div
        onClick={onClick}
        className="group flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 glass-card rounded-2xl hover:border-blue-500/40 transition-all cursor-pointer gap-4"
      >
        <div className="flex items-center gap-6 min-w-0 flex-1">
          <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 group-hover:bg-blue-500 group-hover:text-white transition-all">
            {getCategoryIcon(project.category)}
          </div>
          <div className="min-w-0">
            <h3 className="text-xl font-bold text-white truncate group-hover:text-blue-400 transition-colors uppercase tracking-tight">
              {project.name}
            </h3>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-[9px] font-black uppercase text-slate-500 tracking-widest">{project.category}</span>
              <div className="w-1 h-1 bg-slate-800 rounded-full" />
              <span className={`text-[9px] font-black uppercase tracking-widest ${project.status === 'active' ? 'text-emerald-500' : 'text-slate-600'}`}>
                {project.status}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-10">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">Fragments</span>
            <span className="text-lg font-black text-blue-400 leading-none">{fragmentCount}</span>
          </div>

          <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-600 group-hover:text-blue-400 group-hover:border-blue-500/30 transition-all">
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  // Grid View (Default)
  return (
    <div
      onClick={onClick}
      className="group relative flex flex-col glass-card rounded-[2.5rem] p-8 transition-all duration-500 hover:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] hover:border-blue-500/40 cursor-pointer h-full"
    >
      <div className="flex justify-between items-start mb-10">
        <div className="w-14 h-14 flex items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20 group-hover:bg-blue-500 group-hover:text-white transition-all shadow-lg shadow-blue-500/5">
          {getCategoryIcon(project.category)}
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-1">Fragments</span>
          <span className="text-3xl font-black text-blue-500 drop-shadow-sm">{fragmentCount}</span>
        </div>
      </div>

      <div className="flex-grow">
        <div className="flex items-center gap-2 mb-4">
          <span className={`w-2 h-2 rounded-full ${project.status === 'active' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`} />
          <span className={`text-[10px] font-black uppercase tracking-widest ${project.status === 'active' ? 'text-emerald-500/80' : 'text-slate-600'}`}>
            {project.status}
          </span>
        </div>
        <h3 className="text-2xl font-black text-white leading-tight uppercase tracking-tighter group-hover:text-blue-400 transition-colors">
          {project.name}
        </h3>
        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em] mt-3">{project.category} Sector</p>
      </div>

      <div className="mt-10 pt-6 border-t border-slate-800/50 flex items-center justify-between opacity-40 group-hover:opacity-100 transition-all">
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Access Archive</span>
        <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-slate-600">
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </div>
      </div>
    </div>
  );
};
