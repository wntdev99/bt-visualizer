import { create } from 'zustand'

export type AppMode = 'editor' | 'monitor' | 'replay'

interface AppState {
  mode: AppMode
  setMode: (mode: AppMode) => void
  sidebarOpen: boolean
  toggleSidebar: () => void
}

export const useAppStore = create<AppState>()((set) => ({
  mode: 'editor',
  setMode: (mode) => set({ mode }),
  sidebarOpen: true,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
}))
