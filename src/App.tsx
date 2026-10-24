import React from 'react';
import { StoreProvider, useStore, NavTab } from './state/storeContext';
import { HomeView } from './features/home/HomeView';
import { RoutesView } from './features/routes/RoutesView';
import { ChargersView } from './features/chargers/ChargersView';
import { ExplainView } from './features/explain/ExplainView';
import { SimulatorView } from './features/simulator/SimulatorView';
import { AboutView } from './features/about/AboutView';
import { SampleDataBanner } from './components/SampleDataBanner';
import {
  Compass,
  Route as RouteIcon,
  Zap,
  HelpCircle,
  SlidersHorizontal,
  Info,
  Car,
  Bike,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';

const AppContent: React.FC = () => {
  const { state, dispatch } = useStore();
  const { navTab, vehicle } = state;

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; badge?: string }> = [
    { id: 'home', label: 'Range Prediction', icon: <Compass className="w-4 h-4" /> },
    { id: 'routes', label: 'Route Planner', icon: <RouteIcon className="w-4 h-4" /> },
    { id: 'chargers', label: 'Charging Stations', icon: <Zap className="w-4 h-4" /> },
    { id: 'explain', label: 'Why This Estimate', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'simulator', label: 'Trip Simulator', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: 'about', label: 'Data & Model Info', icon: <Info className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#1D2421] flex flex-col font-sans">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E3E6E0] px-4 sm:px-6 py-3 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0F5D44] flex items-center justify-center text-white font-black text-lg shadow-sm">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-[#1D2421]">
                  Will I Make It?
                </h1>
                <span className="hidden sm:inline-block text-[11px] font-semibold text-[#0F5D44] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Indian EV Confidence Engine
                </span>
              </div>
              <p className="text-[11px] text-[#5A645F] hidden sm:block">
                Arrival probability &bull; Elevation terrain &bull; Charger reliability
              </p>
            </div>
          </div>

          {/* Right Controls: Active Vehicle Chip & Sample Data Indicator */}
          <div className="flex items-center gap-2.5">
            {/* Active Vehicle Chip */}
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'home' })}
              aria-label={`Active vehicle ${vehicle.name}`}
              className="hidden md:inline-flex items-center gap-2 px-3 py-1 bg-stone-100 hover:bg-stone-200/80 border border-stone-200 rounded-xl text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
            >
              {vehicle.type === 'car' ? (
                <Car className="w-3.5 h-3.5 text-[#0F5D44]" />
              ) : (
                <Bike className="w-3.5 h-3.5 text-[#0F5D44]" />
              )}
              <span className="max-w-[150px] truncate">{vehicle.name.split('(')[0].trim()}</span>
              <span className="font-mono text-[#0F5D44] font-bold">
                {vehicle.currentSocPct}% SoC
              </span>
            </button>

            {/* Persistent Sample Data Mode Indicator */}
            <SampleDataBanner />
          </div>
        </div>
      </header>

      {/* Main Container: Sidebar + Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col md:flex-row pb-20 md:pb-8">
        {/* Desktop Left Sidebar Navigation */}
        <aside className="hidden md:block w-64 shrink-0 p-5 space-y-6 border-r border-[#E3E6E0]">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A645F] px-3 block mb-2">
              Navigation
            </span>
            <nav className="space-y-1" aria-label="Desktop Navigation">
              {navItems.map(item => {
                const isActive = navTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: item.id })}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[#0F5D44] text-white shadow-xs'
                        : 'text-[#5A645F] hover:text-[#1D2421] hover:bg-stone-200/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={isActive ? 'text-white' : 'text-stone-500'}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </div>
                    {isActive && <ChevronRight className="w-3.5 h-3.5 text-white/80" />}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Active Vehicle Snapshot Card */}
          <div className="p-3.5 bg-white rounded-xl border border-[#E3E6E0] space-y-2 text-xs">
            <span className="text-[10px] font-bold text-[#5A645F] uppercase tracking-wider block">
              Active EV Profile
            </span>
            <div className="font-bold text-[#1D2421] text-xs leading-tight">
              {vehicle.name}
            </div>
            <div className="flex items-center justify-between font-mono text-[11px] pt-1 text-stone-600">
              <span>Pack: {vehicle.batteryCapacityKwh} kWh</span>
              <span>SoH: {vehicle.stateOfHealthPct}%</span>
            </div>
            <div className="w-full bg-stone-100 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-[#0F5D44] h-full rounded-full"
                style={{ width: `${vehicle.currentSocPct}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-stone-500">
              <span>Current Charge</span>
              <strong className="text-[#0F5D44] font-mono">{vehicle.currentSocPct}%</strong>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 min-w-0" role="main">
          {navTab === 'home' && <HomeView />}
          {navTab === 'routes' && <RoutesView />}
          {navTab === 'chargers' && <ChargersView />}
          {navTab === 'explain' && <ExplainView />}
          {navTab === 'simulator' && <SimulatorView />}
          {navTab === 'about' && <AboutView />}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#E3E6E0] px-2 py-1.5 flex items-center justify-around z-50 shadow-lg"
      >
        {navItems.map(item => {
          const isActive = navTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: item.id })}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center p-1 rounded-lg text-[10px] font-medium transition-colors ${
                isActive
                  ? 'text-[#0F5D44] font-bold'
                  : 'text-[#5A645F] hover:text-[#1D2421]'
              }`}
            >
              <div
                className={`p-1 rounded-md transition-colors ${
                  isActive ? 'bg-emerald-100 text-[#0F5D44]' : 'text-stone-500'
                }`}
              >
                {item.icon}
              </div>
              <span className="truncate max-w-[54px] text-center leading-tight mt-0.5">
                {item.label.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </nav>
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
