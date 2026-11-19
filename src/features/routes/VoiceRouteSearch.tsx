import React, { useState, useEffect } from 'react';
import { useStore } from '../../state/storeContext';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { parseVoiceTripInput, VoiceTripMatch } from '../../domain/speechParser';
import { Card } from '../../components/Card';
import { Mic, MicOff, ArrowRightLeft } from 'lucide-react';

interface VoiceRouteSearchProps {
  onSearchChange?: (term: string) => void;
}

export const VoiceRouteSearch: React.FC<VoiceRouteSearchProps> = ({ onSearchChange }) => {
  const { state, dispatch, allCityPairs } = useStore();

  const currentPair = allCityPairs.find(p => p.id === state.selectedCityPairId);
  const [originInput, setOriginInput] = useState<string>(currentPair?.origin || 'Bengaluru');
  const [destInput, setDestInput] = useState<string>(currentPair?.destination || 'Mysuru');
  const [activeMicTarget, setActiveMicTarget] = useState<'all' | 'origin' | 'destination' | null>(null);
  const [lastMatch, setLastMatch] = useState<VoiceTripMatch | null>(null);

  useEffect(() => {
    if (currentPair) {
      setOriginInput(currentPair.origin);
      setDestInput(currentPair.destination);
    }
  }, [currentPair]);

  const handleSpeechResult = (transcript: string, isFinal: boolean) => {
    if (!isFinal || !transcript) return;

    if (activeMicTarget === 'origin') {
      setOriginInput(transcript);
      const match = parseVoiceTripInput(`${transcript} to ${destInput}`, allCityPairs);
      setLastMatch(match);
      if (match.matchedPairId) {
        dispatch({ type: 'SET_CITY_PAIR', payload: match.matchedPairId });
      }
      setActiveMicTarget(null);
    } else if (activeMicTarget === 'destination') {
      setDestInput(transcript);
      const match = parseVoiceTripInput(`${originInput} to ${transcript}`, allCityPairs);
      setLastMatch(match);
      if (match.matchedPairId) {
        dispatch({ type: 'SET_CITY_PAIR', payload: match.matchedPairId });
      }
      setActiveMicTarget(null);
    } else {
      const match = parseVoiceTripInput(transcript, allCityPairs);
      setLastMatch(match);
      if (match.detectedOrigin) setOriginInput(match.detectedOrigin);
      if (match.detectedDestination) setDestInput(match.detectedDestination);

      if (match.matchedPairId) {
        dispatch({ type: 'SET_CITY_PAIR', payload: match.matchedPairId });
        onSearchChange?.('');
      } else {
        onSearchChange?.(transcript);
      }
      setActiveMicTarget(null);
    }
  };

  const {
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    simulateTranscript,
  } = useSpeechRecognition({
    lang: 'en-IN',
    onResult: handleSpeechResult,
  });

  const toggleListen = (target: 'all' | 'origin' | 'destination') => {
    if (isListening) {
      stopListening();
      setActiveMicTarget(null);
    } else {
      setActiveMicTarget(target);
      startListening();
    }
  };

  const handleSwap = () => {
    const tempOrigin = originInput;
    const tempDest = destInput;
    setOriginInput(tempDest);
    setDestInput(tempOrigin);

    const match = parseVoiceTripInput(`${tempDest} to ${tempOrigin}`, allCityPairs);
    if (match.matchedPairId) {
      dispatch({ type: 'SET_CITY_PAIR', payload: match.matchedPairId });
      setLastMatch(match);
    }
  };

  const handleSelectCorridor = (pairId: string) => {
    dispatch({ type: 'SET_CITY_PAIR', payload: pairId });
    const selected = allCityPairs.find(p => p.id === pairId);
    if (selected) {
      setOriginInput(selected.origin);
      setDestInput(selected.destination);
      setLastMatch({
        rawTranscript: `${selected.origin} to ${selected.destination}`,
        detectedOrigin: selected.origin,
        detectedDestination: selected.destination,
        matchedPairId: selected.id,
        matchedPair: selected,
        confidence: 'high',
        message: `Selected: ${selected.origin} to ${selected.destination}`,
      });
    }
  };

  const handleQuickPrompt = (phrase: string) => {
    setActiveMicTarget('all');
    simulateTranscript(phrase);
    handleSpeechResult(phrase, true);
  };

  const handleTypedSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = `${originInput.trim()} to ${destInput.trim()}`;
    const match = parseVoiceTripInput(query, allCityPairs);
    setLastMatch(match);
    if (match.matchedPairId) {
      dispatch({ type: 'SET_CITY_PAIR', payload: match.matchedPairId });
      onSearchChange?.('');
    } else {
      onSearchChange?.(destInput.trim() || originInput.trim());
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div>
          <h2 className="text-base font-bold text-gray-900">Find or Speak a Route</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Type your start and destination cities, choose from the list, or click Speak Route.
          </p>
        </div>

        <button
          type="button"
          onClick={() => toggleListen('all')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
            isListening && activeMicTarget === 'all'
              ? 'bg-red-600 text-white'
              : 'bg-green-700 hover:bg-green-800 text-white'
          }`}
          aria-label="Speak route with microphone"
        >
          {isListening && activeMicTarget === 'all' ? (
            <>
              <MicOff className="w-4 h-4" />
              <span>Stop Listening</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span>Speak Route</span>
            </>
          )}
        </button>
      </div>

      {isListening && (
        <div className="bg-red-50 border border-red-200 rounded-md p-3 flex items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-semibold text-red-900 block">Listening... say a route like "Bengaluru to Mysuru"</span>
            <span className="text-red-700">
              {interimTranscript || transcript || 'Waiting for speech...'}
            </span>
          </div>
          <button
            type="button"
            onClick={stopListening}
            className="px-2.5 py-1 text-xs font-semibold text-red-900 bg-white border border-red-300 rounded cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-md p-2.5 text-xs text-amber-900">
          {error}
        </div>
      )}

      {lastMatch && !isListening && (
        <div className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-xs text-gray-700 flex items-center justify-between gap-2">
          <span>{lastMatch.message}</span>
          {lastMatch.matchedPair && (
            <span className="font-medium text-gray-900 shrink-0">
              {lastMatch.matchedPair.typicalDistanceKm} km
            </span>
          )}
        </div>
      )}

      {/* Route Search Form Fields */}
      <form
        onSubmit={handleTypedSearch}
        className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1.3fr] items-end gap-3"
      >
        <div>
          <label htmlFor="route-origin-input" className="block text-xs font-medium text-gray-700 mb-1">
            Starting City
          </label>
          <div className="relative flex items-center">
            <input
              id="route-origin-input"
              type="text"
              value={originInput}
              onChange={e => setOriginInput(e.target.value)}
              placeholder="e.g. Bengaluru"
              className="w-full text-sm bg-white border border-gray-300 rounded-md pl-3 pr-9 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-700/30 focus:border-green-700"
            />
            <button
              type="button"
              onClick={() => toggleListen('origin')}
              aria-label="Speak starting city"
              className={`absolute right-2 p-1 rounded cursor-pointer ${
                isListening && activeMicTarget === 'origin'
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-green-700'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap starting and destination cities"
            title="Swap cities"
            className="p-2 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-600 cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label htmlFor="route-dest-input" className="block text-xs font-medium text-gray-700 mb-1">
            Destination City
          </label>
          <div className="relative flex items-center">
            <input
              id="route-dest-input"
              type="text"
              value={destInput}
              onChange={e => {
                setDestInput(e.target.value);
                onSearchChange?.(e.target.value);
              }}
              placeholder="e.g. Mysuru"
              className="w-full text-sm bg-white border border-gray-300 rounded-md pl-3 pr-9 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-700/30 focus:border-green-700"
            />
            <button
              type="button"
              onClick={() => toggleListen('destination')}
              aria-label="Speak destination city"
              className={`absolute right-2 p-1 rounded cursor-pointer ${
                isListening && activeMicTarget === 'destination'
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-green-700'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <button
            type="submit"
            className="w-full md:w-auto px-3.5 py-2 text-sm font-semibold bg-gray-900 hover:bg-gray-800 text-white rounded-md cursor-pointer"
          >
            Find
          </button>
        </div>

        <div>
          <label htmlFor="voice-corridor-select" className="block text-xs font-medium text-gray-700 mb-1">
            Or Pick a Corridor
          </label>
          <select
            id="voice-corridor-select"
            value={state.selectedCityPairId}
            onChange={e => handleSelectCorridor(e.target.value)}
            className="w-full text-sm bg-white border border-gray-300 rounded-md px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-700/30 focus:border-green-700"
          >
            {allCityPairs.map(cp => (
              <option key={cp.id} value={cp.id}>
                {cp.origin} to {cp.destination} ({cp.typicalDistanceKm} km)
              </option>
            ))}
          </select>
        </div>
      </form>

      {/* Quick Route Samples */}
      <div className="pt-2 border-t border-gray-200 flex flex-wrap items-center gap-2">
        <span className="text-xs text-gray-500">Popular routes:</span>
        {[
          'Bengaluru to Mysuru',
          'Delhi to Jaipur',
          'Pune to Mumbai',
          'Chennai to Pondicherry',
          'Bengaluru to Coorg',
        ].map(phrase => (
          <button
            key={phrase}
            type="button"
            onClick={() => handleQuickPrompt(phrase)}
            className="text-xs bg-gray-100 hover:bg-gray-200 border border-gray-200 text-gray-700 px-2.5 py-1 rounded transition-colors cursor-pointer"
          >
            {phrase}
          </button>
        ))}
      </div>
    </Card>
  );
};
