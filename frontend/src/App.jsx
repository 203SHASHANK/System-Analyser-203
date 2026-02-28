import React, { useState, useEffect } from 'react';
import { LayoutDashboard, ListTree, Activity, Settings as SettingsIcon, HardDrive, Network, Box, Zap, Book } from 'lucide-react';
import Dashboard from './Dashboard';
import Processes from './Processes';
import Services from './Services';
import Docker from './Docker';
import Optimization from './Optimization';
import Documentation from './Documentation';
import Settings from './Settings';

const App = () => {
  const [activeTab, setActiveTab] = useState('dashboard');

  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'processes', icon: ListTree, label: 'Processes' },
    { id: 'docker', icon: Box, label: 'Docker' },
    { id: 'services', icon: Activity, label: 'Services' },
    { id: 'optimization', icon: Zap, label: 'Optimization' },
    { id: 'documentation', icon: Book, label: 'Documentation' },
    { id: 'settings', icon: SettingsIcon, label: 'Settings' }
  ];

  // Apply theme and settings to DOM
  const applySettings = () => {
    try {
      const stored = localStorage.getItem('osa_settings');
      if (stored) {
        const settings = JSON.parse(stored);

        // Theme
        // Enforce dark mode as the default for the 'System' option
        if (settings.themeMode === 'Light') {
          document.documentElement.classList.add('theme-light');
        } else {
          document.documentElement.classList.remove('theme-light');
        }

        // Animations
        if (settings.animationsEnabled === false) {
          document.documentElement.classList.add('theme-no-animations');
        } else {
          document.documentElement.classList.remove('theme-no-animations');
        }

        // Compact Mode
        if (settings.compactMode === true) {
          document.documentElement.classList.add('theme-compact');
        } else {
          document.documentElement.classList.remove('theme-compact');
        }

        // Accent
        if (settings.accentColor) {
          document.documentElement.setAttribute('data-accent', settings.accentColor);
        }
      }
    } catch (e) {
      console.error("Failed to apply global settings", e);
    }
  };

  useEffect(() => {
    applySettings(); // Initial load

    // Listen for custom event emitted by Settings.jsx
    const handleSettingsUpdate = () => applySettings();
    window.addEventListener('osa_settings_updated', handleSettingsUpdate);

    return () => window.removeEventListener('osa_settings_updated', handleSettingsUpdate);
  }, []);

  return (
    <div className="flex h-screen bg-dark-bg text-text-off-white overflow-hidden transition-colors duration-300">
      {/* Sidebar Navigation */}
      <aside className="w-64 glass-panel m-4 flex flex-col items-center py-8 relative shadow-[0_0_15px_rgba(102,252,241,0.1)]">
        <div className="flex flex-col items-center mb-10 w-full px-6">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-neon-blue to-neon-blue-dark flex items-center justify-center shadow-[0_0_20px_rgba(102,252,241,0.4)] mb-4">
            <Activity className="text-dark-bg w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold tracking-wide neon-text">vAnalyzer</h1>
          <p className="text-xs text-text-off-white/60 mt-1 uppercase tracking-widest">Ubuntu Native</p>
        </div>

        <nav className="w-full flex-1 px-4 space-y-2">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 group
                ${activeTab === item.id
                  ? 'bg-neon-blue/10 text-neon-blue border border-neon-blue/30 shadow-[0_0_10px_rgba(102,252,241,0.1)]'
                  : 'text-text-off-white/70 hover:bg-white/5 hover:text-white'
                }`}
            >
              <item.icon className={`w-5 h-5 transition-transform duration-300 ${activeTab === item.id ? 'scale-110' : 'group-hover:scale-110'}`} />
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto px-6 w-full text-center">
          <p className="text-[10px] text-text-off-white/40">v1.0.0 &bull; Secure Mode</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 pl-0">
        <div className="h-full glass-panel overflow-y-auto overflow-x-hidden p-8 scroll-smooth">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'processes' && <Processes />}
          {activeTab === 'docker' && <Docker />}
          {activeTab === 'services' && <Services />}
          {activeTab === 'optimization' && <Optimization />}
          {activeTab === 'documentation' && <Documentation />}
          {activeTab === 'settings' && <Settings />}
        </div>
      </main>
    </div>
  );
};

export default App;
