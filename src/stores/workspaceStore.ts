import { create } from 'zustand';

interface Workspace {
  id: string;
  name: string;
  slug: string;
  plan: 'FREE' | 'PRO' | 'ENTERPRISE';
  role: 'OWNER' | 'EDITOR' | 'VIEWER';
}

interface WorkspaceState {
  activeWorkspace: Workspace | null;
  workspaces: Workspace[];
  setActiveWorkspace: (workspace: Workspace) => void;
  setWorkspaces: (workspaces: Workspace[]) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeWorkspace: null,
  workspaces: [],
  setActiveWorkspace: (workspace) => {
    set({ activeWorkspace: workspace });
    if (typeof window !== 'undefined') {
      localStorage.setItem('forge-active-workspace', workspace.id);
    }
  },
  setWorkspaces: (workspaces) => {
    set({ workspaces });
    // Auto-select workspace if none is active
    set((state) => {
      if (!state.activeWorkspace && workspaces.length > 0) {
        const savedId = typeof window !== 'undefined' ? localStorage.getItem('forge-active-workspace') : null;
        const saved = savedId ? workspaces.find(w => w.id === savedId) : undefined;
        return { activeWorkspace: saved ?? workspaces[0] ?? null };
      }
      return {};
    });
  },
}));
