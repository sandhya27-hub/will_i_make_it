import React from 'react';
import { StoreProvider, useStore, NavTab } from './state/storeContext';
import { HomeView } from './features/home/HomeView';
import { RoutesView } from './features/routes/RoutesView';
import { ChargersView } from './features/chargers/ChargersView';
import { AboutView } from './features/about/AboutView';
import { Zap } from 'lucide-react';

const AppContent: React.FC = () => {
  const { state, dispatch } = useStore();
  const { navTab } = state;

  const navItems: Array<{ id: NavTab; label: string }> = [
    { id: 'home', label: 'Trip Check' },
    { id: 'routes', label: 'Routes' },
    { id: 'chargers', label: 'Chargers' },
    { id: 'about', label: 'About' },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-gray-900 flex flex-col font-sans">
      {/* Simple Top Header & Navigation */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'home' })}
            className="flex items-center gap-2 text-left cursor-pointer"
          >
            <span className="w-7 h-7 rounded-md bg-green-700 text-white flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </span>
            <span className="text-base font-bold text-gray-900 tracking-tight">
              Will I Make It?
            </span>
          </button>

          <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2 flex-wrap">
            {navItems.map(item => {
              const isActive = navTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: item.id })}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-green-700 text-white'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-8" role="main">
        {navTab === 'home' && <HomeView />}
        {navTab === 'routes' && <RoutesView />}
        {navTab === 'chargers' && <ChargersView />}
        {navTab === 'about' && <AboutView />}
      </main>

      {/* Simple Footer */}
      <footer className="border-t border-gray-200 bg-white py-4 px-4 text-center text-xs text-gray-500">
        Will I Make It? &mdash; Simple EV highway trip checker for India. Weather from Open-Meteo; charger status uses sample data.
      </footer>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
};

export default App;
