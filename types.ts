
export type ProjectCategory = 'web' | 'mobile' | 'backend' | 'script' | 'research';
export type ProjectStatus = 'active' | 'archived' | 'paused' | 'on-hold';

export interface Location {
  localPath?: string;
  repoUrl?: string;
  liveUrl?: string;
}

export interface Credential {
  id: string;
  label: string;
  value: string; // This will be encrypted in storage
  type: 'database' | 'api_key' | 'ssh' | 'env_var' | 'other';
  isEncrypted: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  tags: string[];
  locations: Location;
  credentials: Credential[];
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface VaultState {
  projects: Project[];
  isLocked: boolean;
  masterKeySet: boolean;
}
