import React from 'react';
import { useStore } from '../../state/storeContext';
import { RouteCard } from './RouteCard';
import { VoiceRouteSearch } from './VoiceRouteSearch';

export const RoutesView: React.FC = () => {
  const {
    state,
    dispatch,
    activeRoute,
    alternateRouteEvaluations,
  } = useStore();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Compare Highway Routes</h1>
        <p className="text-sm text-gray-600 mt-1">
          Search or speak your trip, then compare route options for your {state.vehicle.name.split('(')[0].trim()} at {state.vehicle.currentSocPct}% battery.
        </p>
      </div>

      <VoiceRouteSearch />

      <div className="space-y-3">
        <h2 className="text-base font-bold text-gray-900">
          Available Options ({alternateRouteEvaluations.length})
        </h2>

        <div className="space-y-4">
          {alternateRouteEvaluations.map(ev => (
            <RouteCard
              key={ev.route.id}
              evaluation={ev}
              isSelected={ev.route.id === activeRoute.id}
              onSelect={() => dispatch({ type: 'SELECT_ROUTE', payload: ev.route.id })}
              onUseAndCheck={() => {
                dispatch({ type: 'SELECT_ROUTE', payload: ev.route.id });
                dispatch({ type: 'CHECK_TRIP' });
                dispatch({ type: 'SET_NAV_TAB', payload: 'home' });
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
