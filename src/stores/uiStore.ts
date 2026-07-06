import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  aiChatOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleAiChat: () => void;
  setAiChatOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  aiChatOpen: false,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),
  toggleAiChat: () => set((state) => ({ aiChatOpen: !state.aiChatOpen })),
  setAiChatOpen: (open: boolean) => set({ aiChatOpen: open }),
}));
