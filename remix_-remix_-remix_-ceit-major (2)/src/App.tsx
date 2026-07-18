import { useState, useEffect } from 'react';
import { ActiveTab, User } from './types';
import Header from './components/Header';
import LoginView from './components/LoginView';
import HomeView from './components/HomeView';
import MembersView from './components/MembersView';
import TripsView from './components/TripsView';
import LabView from './components/LabView';
import ProjectsView from './components/ProjectsView';
import ProfileView from './components/ProfileView';
import AdminView from './components/AdminView';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [isSessionLoading, setIsSessionLoading] = useState<boolean>(true);

  // Synchronize user login state with server-side secure HTTP-only cookies on startup
  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const text = await response.text();
          let result: any = {};
          try {
            result = text ? JSON.parse(text) : {};
          } catch (e) {
            console.warn('Failed to parse session response as JSON:', text);
            setCurrentUser(null);
            return;
          }
          if (result.user) {
            setCurrentUser(result.user);
          } else {
            setCurrentUser(null);
          }
        } else {
          setCurrentUser(null);
        }
      } catch (error) {
        console.error('Failed to parse secure database session:', error);
        setCurrentUser(null);
      } finally {
        setIsSessionLoading(false);
      }
    };
    checkSession();
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setActiveTab('home');
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout request failed:', err);
    }
    setCurrentUser(null);
    setActiveTab('home');
  };

  if (isSessionLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-500 font-mono tracking-wider uppercase">
          Verifying secure Supabase database session...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-between text-slate-800 antialiased font-sans">
      <div className="w-full flex flex-col">
        {/* Navigation Bar */}
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          currentUser={currentUser}
          onLogout={handleLogout}
        />

        {/* Core Main View Container */}
        <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-grow">
          {!currentUser ? (
            <LoginView onLoginSuccess={handleLoginSuccess} />
          ) : (
            <div id="portal-content" className="w-full">
              {activeTab === 'home' && <HomeView onNavigate={setActiveTab} currentUser={currentUser} />}
              {activeTab === 'members' && <MembersView currentUser={currentUser} />}
              {activeTab === 'trips' && <TripsView currentUser={currentUser} />}
              {activeTab === 'lab' && <LabView currentUser={currentUser} />}
              {activeTab === 'projects' && <ProjectsView currentUser={currentUser} />}
              {activeTab === 'profile' && (
                <ProfileView currentUser={currentUser} onProfileUpdate={setCurrentUser} />
              )}
              {activeTab === 'admin' && currentUser.role === 'admin' && (
                <AdminView currentUser={currentUser} />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Aesthetic Footer */}
      <footer className="w-full bg-white border-t border-slate-100 py-6 text-center text-slate-400 text-xs mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-medium font-mono tracking-tight text-slate-400">
            © {new Date().getFullYear()} Computer Engineering and Information Technology (CEIT) Major.
          </p>
          <div className="flex items-center space-x-4 text-[11px] font-medium text-slate-400">
            <span className="hover:text-indigo-600 cursor-pointer transition-colors" onClick={() => currentUser && setActiveTab('home')}>Portal Hub</span>
            <span>•</span>
            <span className="hover:text-indigo-600 cursor-pointer transition-colors" onClick={() => currentUser && setActiveTab('members')}>Student Directory</span>
            <span>•</span>
            <span className="hover:text-indigo-600 cursor-pointer transition-colors" onClick={() => currentUser && setActiveTab('projects')}>Build Roadmap</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
