import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import AIChat from '../ai/AIChat';
import { useUIStore } from '../../stores/uiStore';

export default function MainLayout() {
  const { sidebarOpen, aiChatOpen } = useUIStore();

  return (
    <div className="flex h-screen overflow-hidden bg-secondary-50">
      <Sidebar />

      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'}`}>
        <Header />
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>

      <AIChat isOpen={aiChatOpen} />
    </div>
  );
}
