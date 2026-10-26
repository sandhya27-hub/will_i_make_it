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
  ChevronRight,
  BatteryMedium,
} from 'lucide-react';

const AppContent: React.FC = () => {
  const { state, dispatch } = useStore();
  const { navTab, vehicle } = state;

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Range & Arrival', icon: <Compass className="w-4 h-4" /> },
    { id: 'routes', label: 'Route Planner', icon: <RouteIcon className="w-4 h-4" /> },
    { id: 'chargers', label: 'Charging Stops', icon: <Zap className="w-4 h-4" /> },
    { id: 'explain', label: 'Energy Factors', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'simulator', label: 'Trip Simulator', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: 'about', label: 'Model Details', icon: <Info className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111827] flex flex-col font-sans">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-3 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0F5D44] flex items-center justify-center text-white shadow-xs">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-bold tracking-tight text-[#111827]">
                  Will I Make It?
                </span>
                <span className="text-xs text-stone-500 hidden sm:inline">
                  · Indian EV Highway Range Assistant
                </span>
              </div>
              <p className="text-xs text-stone-500 hidden sm:block">
                Arrival confidence with elevation, weather, AC load &amp; reliable chargers
              </p>
            </div>
          </div>

          {/* Right Controls: Active Vehicle & Trip Info */}
          <div className="flex items-center gap-2.5">
            {/* Active Vehicle Chip */}
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'home' })}
              aria-label={`Current vehicle: ${vehicle.name}, battery at ${vehicle.currentSocPct}%`}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
            >
              {vehicle.type === 'car' ? (
                <Car className="w-3.5 h-3.5 text-[#0F5D44]" />
              ) : (
                <Bike className="w-3.5 h-3.5 text-[#0F5D44]" />
              )}
              <span className="max-w-[130px] sm:max-w-[180px] truncate">
                {vehicle.name.split('(')[0].trim()}
              </span>
              <span className="font-mono text-[#0F5D44] font-bold flex items-center gap-1">
                <BatteryMedium className="w-3.5 h-3.5" />
                {vehicle.currentSocPct}%
              </span>
            </button>

            {/* Trip & Model Info Popover */}
            <SampleDataBanner />
          </div>
        </div>
      </header>

      {/* Main Container: Sidebar + Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col md:flex-row pb-20 md:pb-8">
        {/* Desktop Left Sidebar Navigation */}
        <aside className="hidden md:block w-60 shrink-0 p-4 space-y-6 border-r border-[#E5E7EB]">
          <div>
            <span className="text-xs font-semibold text-stone-500 px-3 block mb-2">
              Trip Navigation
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
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0F5D44] text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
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

          {/* Active Vehicle Status Card */}
          <div className="p-3.5 bg-white rounded-xl border border-stone-200 space-y-2.5 text-xs shadow-xs">
            <span className="text-[11px] font-semibold text-stone-500 block">
              Active Vehicle
            </span>
            <div className="font-bold text-stone-900 leading-tight">
              {vehicle.name}
            </div>
            <div className="flex items-center justify-between font-mono text-[11px] text-stone-600">
              <span>Battery: {vehicle.batteryCapacityKwh} kWh</span>
              <span>Health: {vehicle.stateOfHealthPct}%</span>
            </div>
            <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  vehicle.currentSocPct > 35
                    ? 'bg-[#0F5D44]'
                    : vehicle.currentSocPct > 15
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${vehicle.currentSocPct}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[11px] text-stone-600">
              <span>Current Charge</span>
              <span className="text-[#0F5D44] font-mono font-bold">{vehicle.currentSocPct}%</span>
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
        className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-[#E5E7EB] px-2 py-2 flex items-center justify-around z-50 shadow-md"
      >
        {navItems.map(item => {
          const isActive = navTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: item.id })}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center p-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer min-w-[50px] ${
                isActive
                  ? 'text-[#0F5D44] font-bold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <div
                className={`p-1 rounded-md transition-colors ${
                  isActive ? 'bg-emerald-100 text-[#0F5D44]' : 'text-stone-500'
                }`}
              >
                {item.icon}
              </div>
              <span className="truncate max-w-[58px] text-center leading-tight mt-0.5">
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
