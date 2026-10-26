import React, { useState, useEffect } from 'react';
import { useStore } from '../../state/storeContext';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { parseVoiceTripInput, VoiceTripMatch } from '../../domain/speechParser';
import { Mic, MicOff, ArrowRightLeft, AlertCircle, CheckCircle2, Volume2, MapPin, Search } from 'lucide-react';

interface VoiceRouteSearchProps {
  onSearchChange?: (term: string) => void;
}

export const VoiceRouteSearch: React.FC<VoiceRouteSearchProps> = ({ onSearchChange }) => {
  const { state, dispatch, allCityPairs, activeRoute } = useStore();

  const currentPair = allCityPairs.find(p => p.id === state.selectedCityPairId);
  const [originInput, setOriginInput] = useState<string>(currentPair?.origin || 'Bengaluru');
  const [destInput, setDestInput] = useState<string>(currentPair?.destination || 'Mysuru');
  const [activeMicTarget, setActiveMicTarget] = useState<'all' | 'origin' | 'destination' | null>(null);
  const [lastMatch, setLastMatch] = useState<VoiceTripMatch | null>(null);

  // Sync inputs when active pair changes externally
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
    isSupported,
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
        message: `Corridor selected: ${selected.origin} → ${selected.destination}`,
      });
    }
  };

  const handleQuickPrompt = (phrase: string) => {
    setActiveMicTarget('all');
    simulateTranscript(phrase);
    handleSpeechResult(phrase, true);
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Top Bar: Title & Voice Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200">
        <div>
          <h3 className="text-base font-bold text-stone-900">
            Voice &amp; Destination Search
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Tap the microphone and say your route (e.g. &ldquo;Bengaluru to Mysuru&rdquo;) or select below.
          </p>
        </div>

        {/* Global Speak Button */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleListen('all')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isListening && activeMicTarget === 'all'
                ? 'bg-rose-600 text-white shadow-md'
                : 'bg-[#0F5D44] text-white hover:bg-[#0c4b37] shadow-xs'
            }`}
            title="Speak your full trip"
            aria-label="Speak trip with microphone"
          >
            {isListening && activeMicTarget === 'all' ? (
              <>
                <MicOff className="w-4 h-4" />
                <span>Listening... Click to Stop</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-emerald-200" />
                <span>Speak Route</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Active Listening Indicator */}
      {isListening && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-center justify-between gap-3 animate-in fade-in duration-150">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-rose-600 text-white shrink-0">
              <Mic className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-rose-900">
                Listening... Speak your city or route now
              </p>
              <p className="text-xs text-rose-700 italic">
                {interimTranscript || transcript || (activeMicTarget === 'all' ? 'Say e.g. "Bengaluru to Mysuru" or "Delhi to Jaipur"' : 'Say city name clearly')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={stopListening}
            className="px-3 py-1.5 text-xs font-bold text-rose-900 bg-rose-200 hover:bg-rose-300 rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {/* Speech error notice */}
      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">Microphone notice: </span>
            {error}
          </div>
        </div>
      )}

      {/* Last Match Feedback */}
      {lastMatch && !isListening && (
        <div className={`rounded-xl p-3 text-xs flex items-center justify-between border ${
          lastMatch.confidence === 'high'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : lastMatch.confidence === 'medium'
            ? 'bg-blue-50 border-blue-200 text-blue-900'
            : 'bg-stone-50 border-stone-200 text-stone-700'
        }`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${
              lastMatch.confidence === 'high' ? 'text-[#0F5D44]' : 'text-blue-600'
            }`} />
            <div>
              <span className="font-bold">
                {lastMatch.rawTranscript ? `"${lastMatch.rawTranscript}": ` : ''}
              </span>
              <span>{lastMatch.message}</span>
            </div>
          </div>
          {lastMatch.matchedPair && (
            <span className="text-xs font-mono font-bold text-stone-700 bg-white px-2 py-0.5 rounded border border-emerald-300">
              {lastMatch.matchedPair.typicalDistanceKm} km
            </span>
          )}
        </div>
      )}

      {/* Origin & Destination Inputs with individual Mic buttons */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_1.5fr] items-center gap-3">
        {/* Origin field */}
        <div className="relative">
          <label htmlFor="route-origin-input" className="block text-xs font-semibold text-stone-700 mb-1">
            Starting City
          </label>
          <div className="relative flex items-center">
            <MapPin className="w-4 h-4 text-[#0F5D44] absolute left-3 pointer-events-none" />
            <input
              id="route-origin-input"
              type="text"
              value={originInput}
              onChange={e => setOriginInput(e.target.value)}
              placeholder="e.g. Bengaluru, Delhi, Mumbai"
              className="w-full text-xs font-semibold bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-10 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F5D44]/30"
            />
            <button
              type="button"
              onClick={() => toggleListen('origin')}
              className={`absolute right-2 p-1.5 rounded-lg transition-colors cursor-pointer ${
                isListening && activeMicTarget === 'origin'
                  ? 'bg-rose-600 text-white'
                  : 'text-stone-400 hover:text-[#0F5D44] hover:bg-stone-100'
              }`}
              title="Speak starting city"
              aria-label="Speak starting city"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Swap button */}
        <div className="flex justify-center md:pt-5">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap Origin and Destination"
            aria-label="Swap origin and destination"
            className="p-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 hover:text-stone-900 transition-colors cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Destination field with Voice Dictation */}
        <div className="relative">
          <label htmlFor="route-dest-input" className="block text-xs font-semibold text-stone-700 mb-1">
            Destination City
          </label>
          <div className="relative flex items-center">
            <MapPin className="w-4 h-4 text-rose-500 absolute left-3 pointer-events-none" />
            <input
              id="route-dest-input"
              type="text"
              value={destInput}
              onChange={e => {
                setDestInput(e.target.value);
                onSearchChange?.(e.target.value);
              }}
              placeholder="e.g. Mysuru, Jaipur, Pune"
              className="w-full text-xs font-semibold bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-10 py-2.5 text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F5D44]/30"
            />
            <button
              type="button"
              onClick={() => toggleListen('destination')}
              className={`absolute right-2 p-1.5 rounded-lg transition-colors cursor-pointer ${
                isListening && activeMicTarget === 'destination'
                  ? 'bg-rose-600 text-white'
                  : 'text-stone-400 hover:text-rose-600 hover:bg-stone-100'
              }`}
              title="Speak destination city"
              aria-label="Speak destination city"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Corridor Dropdown Selector */}
        <div>
          <label htmlFor="voice-corridor-select" className="block text-xs font-semibold text-stone-700 mb-1">
            Highway Corridor
          </label>
          <select
            id="voice-corridor-select"
            value={state.selectedCityPairId}
            onChange={e => handleSelectCorridor(e.target.value)}
            className="w-full text-xs font-semibold bg-white border border-stone-200 rounded-xl py-2.5 px-3 text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#0F5D44]/30 cursor-pointer"
          >
            {allCityPairs.map(cp => (
              <option key={cp.id} value={cp.id}>
                📍 {cp.origin} &rarr; {cp.destination} ({cp.typicalDistanceKm} km)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Voice Phrases */}
      <div className="pt-2 border-t border-stone-200 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-stone-500 flex items-center gap-1">
          <Volume2 className="w-3.5 h-3.5 text-stone-400" />
          Quick Highway Routes:
        </span>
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
            className="text-xs font-medium bg-stone-100 hover:bg-emerald-50 hover:text-[#0F5D44] hover:border-emerald-200 border border-stone-200 text-stone-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            title={`Select route "${phrase}"`}
          >
            {phrase}
          </button>
        ))}
      </div>
    </div>
  );
};
