import React, { useState, useEffect } from 'react';
import { ActiveTab, User } from '../types';
import { LogOut, Menu, X, Users, Home, Map, Code, User as UserIcon, Shield, FlaskConical, Edit2, RotateCcw } from 'lucide-react';
import ceitLogo from '../assets/images/ceit_aesthetic_logo_1784195923735.jpg';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  currentUser: User | null;
  onLogout: () => void;
}

export default function Header({ activeTab, setActiveTab, currentUser, onLogout }: HeaderProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Logo States for Left Corner
  const [logoUrl, setLogoUrl] = useState(ceitLogo);
  const [logoText, setLogoText] = useState("CEIT Major");
  const [isEditingLogo, setIsEditingLogo] = useState(false);
  const [tempLogoUrl, setTempLogoUrl] = useState('');
  const [tempLogoText, setTempLogoText] = useState('');

  useEffect(() => {
    const fetchHomeConfig = async () => {
      try {
        const res = await fetch('/api/home-config');
        if (res.ok) {
          const data = await res.json();
          if (data.config) {
            setLogoUrl(data.config.logo_url || ceitLogo);
            setLogoText(data.config.logo_text || "CEIT Major");
          }
        }
      } catch (err) {
        console.error("Failed to fetch home-config in header:", err);
      }
    };
    fetchHomeConfig();

    const handleHomeConfigChange = (e: any) => {
      const config = e.detail;
      if (config) {
        if (config.logo_url !== undefined) setLogoUrl(config.logo_url || ceitLogo);
        if (config.logo_text !== undefined) setLogoText(config.logo_text || "CEIT Major");
      }
    };
    window.addEventListener('ceit-home-config-changed', handleHomeConfigChange);
    return () => window.removeEventListener('ceit-home-config-changed', handleHomeConfigChange);
  }, []);

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTempLogoUrl(logoUrl);
    setTempLogoText(logoText);
    setIsEditingLogo(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/home-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logo_url: tempLogoUrl, logo_text: tempLogoText })
      });
      if (response.ok) {
        setLogoUrl(tempLogoUrl);
        setLogoText(tempLogoText);
        setIsEditingLogo(false);
        window.dispatchEvent(new CustomEvent('ceit-home-config-changed', {
          detail: { logo_url: tempLogoUrl, logo_text: tempLogoText }
        }));
      }
    } catch (err) {
      console.error("Failed to save logo config in header:", err);
    }
  };

  const handleReset = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const defaultUrl = '';
    const defaultText = "CEIT Major";
    try {
      const response = await fetch('/api/home-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logo_url: defaultUrl, logo_text: defaultText })
      });
      if (response.ok) {
        setLogoUrl(defaultUrl || ceitLogo);
        setLogoText(defaultText);
        setTempLogoUrl(defaultUrl || ceitLogo);
        setTempLogoText(defaultText);
        setIsEditingLogo(false);
        window.dispatchEvent(new CustomEvent('ceit-home-config-changed', {
          detail: { logo_url: defaultUrl || ceitLogo, logo_text: defaultText }
        }));
      }
    } catch (err) {
      console.error("Failed to reset logo config in header:", err);
    }
  };

  const navItems = [
    { id: 'home' as ActiveTab, label: 'Home', icon: Home },
    { id: 'members' as ActiveTab, label: 'Members', icon: Users },
    { id: 'trips' as ActiveTab, label: 'Trips', icon: Map },
    { id: 'lab' as ActiveTab, label: 'Lab', icon: FlaskConical },
    { id: 'projects' as ActiveTab, label: 'Projects', icon: Code },
  ];

  if (currentUser) {
    navItems.push({ id: 'profile' as ActiveTab, label: 'Profile', icon: UserIcon });
    if (currentUser.role === 'admin') {
      navItems.push({ id: 'admin' as ActiveTab, label: 'Admin', icon: Shield });
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo Brand */}
          <div className="flex items-center relative">
            <div className="flex items-center space-x-2 group">
              <button
                onClick={() => currentUser && setActiveTab('home')}
                className="flex items-center space-x-2.5 cursor-pointer focus:outline-none"
              >
                <img
                  src={logoUrl}
                  alt={logoText}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-lg object-cover border border-slate-200 shadow-xs transition-transform group-hover:scale-105"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = ceitLogo;
                  }}
                />
                <span className="font-display font-bold text-base tracking-tight text-slate-800 hover:text-indigo-600 transition-colors">
                  {logoText}
                </span>
              </button>
              
              {currentUser && currentUser.username !== 'guest' && (
                <button
                  onClick={handleStartEdit}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all cursor-pointer"
                  title="Edit Left Corner Logo"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Float Popover Editor */}
            {isEditingLogo && (
              <div className="absolute top-12 left-0 w-80 bg-white border border-slate-200 rounded-xl shadow-xl p-4 z-50 text-left space-y-3 animate-fadeIn">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono">
                    Edit Left Corner Logo
                  </span>
                  <button
                    onClick={() => setIsEditingLogo(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSave} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                      Logo Image URL:
                    </label>
                    <input
                      type="text"
                      value={tempLogoUrl}
                      onChange={(e) => setTempLogoUrl(e.target.value)}
                      className="block w-full px-2.5 py-1.5 border border-slate-200 bg-slate-50 text-slate-800 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                      placeholder="Enter image URL..."
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                      Logo Text:
                    </label>
                    <input
                      type="text"
                      value={tempLogoText}
                      onChange={(e) => setTempLogoText(e.target.value)}
                      className="block w-full px-2.5 py-1.5 border border-slate-200 bg-slate-50 text-slate-800 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                      placeholder="Enter brand name..."
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1 text-[10px] text-rose-600 hover:text-rose-700 font-semibold font-mono cursor-pointer"
                      title="Reset logo to default"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsEditingLogo(false)}
                        className="px-2.5 py-1 border border-slate-200 text-slate-500 hover:text-slate-800 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Desktop Nav Links */}
          {currentUser && (
            <nav className="hidden md:flex space-x-1" aria-label="Primary navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-${item.id}`}
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsOpen(false);
                    }}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* User Session Info / Logout (Desktop) */}
          <div className="hidden md:flex items-center space-x-4">
            {currentUser ? (
              <div className="flex items-center space-x-3 bg-slate-50 py-1.5 pl-3 pr-2.5 rounded-full border border-slate-100">
                <button
                  onClick={() => setActiveTab('profile')}
                  className="flex items-center space-x-1.5 hover:opacity-80 transition-opacity focus:outline-none cursor-pointer"
                  title="View Profile Settings"
                >
                  <div className="w-5 h-5 rounded-full bg-indigo-100 flex items-center justify-center">
                    <UserIcon className="w-3 h-3 text-indigo-600" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    {currentUser.username}
                  </span>
                </button>
                <button
                  onClick={onLogout}
                  title="Sign out of student portal"
                  className="flex items-center justify-center p-1 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200/50">
                Secure Mode
              </div>
            )}
          </div>

          {/* Mobile hamburger menu button */}
          <div className="flex md:hidden">
            {currentUser && (
              <button
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Toggle navigation menu"
                className="inline-flex items-center justify-center p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && currentUser && (
        <div className="md:hidden bg-white border-b border-slate-100 animate-fadeIn">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-base font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <div className="border-t border-slate-100 pt-4 pb-2 px-4 flex items-center justify-between">
              <button
                onClick={() => {
                  setActiveTab('profile');
                  setIsOpen(false);
                }}
                className="flex items-center space-x-2 text-left focus:outline-none cursor-pointer hover:opacity-80 transition-opacity"
              >
                <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center">
                  <UserIcon className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <p className="text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider">Logged in as</p>
                  <p className="text-sm font-semibold text-slate-700">{currentUser.username}</p>
                </div>
              </button>
              <button
                onClick={() => {
                  onLogout();
                  setIsOpen(false);
                }}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 bg-rose-50/50 hover:bg-rose-50 text-sm font-medium transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
