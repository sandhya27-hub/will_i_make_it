import { RouteCityPair } from '../data/routes';

export interface VoiceTripMatch {
  rawTranscript: string;
  detectedOrigin?: string;
  detectedDestination?: string;
  matchedPairId?: string;
  matchedPair?: RouteCityPair;
  confidence: 'high' | 'medium' | 'low' | 'none';
  message: string;
}

// Common aliases and spoken variants for Indian cities and route endpoints
const CITY_ALIASES: Record<string, string> = {
  bangalore: 'Bengaluru',
  bengaluru: 'Bengaluru',
  blr: 'Bengaluru',
  mysore: 'Mysuru',
  mysuru: 'Mysuru',
  mys: 'Mysuru',
  chennai: 'Chennai',
  madras: 'Chennai',
  maa: 'Chennai',
  puducherry: 'Pondicherry',
  pondicherry: 'Pondicherry',
  pondy: 'Pondicherry',
  pny: 'Pondicherry',
  mumbai: 'Mumbai',
  bombay: 'Mumbai',
  bom: 'Mumbai',
  pune: 'Pune',
  poona: 'Pune',
  pnq: 'Pune',
  nashik: 'Nashik',
  nasik: 'Nashik',
  nsk: 'Nashik',
  delhi: 'Delhi',
  'new delhi': 'Delhi',
  ncr: 'Delhi',
  del: 'Delhi',
  jaipur: 'Jaipur',
  jai: 'Jaipur',
  chandigarh: 'Chandigarh',
  ixc: 'Chandigarh',
  hyderabad: 'Hyderabad',
  secunderabad: 'Hyderabad',
  hyd: 'Hyderabad',
  vijayawada: 'Vijayawada',
  bezawada: 'Vijayawada',
  vga: 'Vijayawada',
  coorg: 'Coorg (Madikeri)',
  madikeri: 'Coorg (Madikeri)',
  kodagu: 'Coorg (Madikeri)',
  koramangala: 'Koramangala (BLR)',
  whitefield: 'Whitefield (BLR)',
};

/**
 * Normalizes a spoken token or phrase to a canonical city name if known.
 */
export function normalizeCityName(raw: string): string {
  const clean = raw.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');
  if (CITY_ALIASES[clean]) {
    return CITY_ALIASES[clean];
  }

  // Check substrings for multi-word or compound cities
  for (const [alias, canonical] of Object.entries(CITY_ALIASES)) {
    if (clean.includes(alias)) {
      return canonical;
    }
  }

  // Capitalize title case fallback
  return clean
    .split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Parses spoken voice transcript to detect origin, destination, and match
 * against available Indian highway corridor city pairs.
 */
export function parseVoiceTripInput(
  rawTranscript: string,
  availablePairs: RouteCityPair[]
): VoiceTripMatch {
  const trimmed = rawTranscript.trim();
  if (!trimmed) {
    return {
      rawTranscript: '',
      confidence: 'none',
      message: 'No speech detected.',
    };
  }

  // Clean voice prefix words: "plan trip from", "navigate from", "go to", "take me to", "from", "trip to"
  let sanitized = trimmed.toLowerCase();
  sanitized = sanitized.replace(/^(hey|hi|hello|please|can you|could you)\s+/i, '');
  sanitized = sanitized.replace(/^(plan (a )?trip|navigate|drive|travel|route|go|take me|show (me )?route)\s+(from\s+|to\s+)?/i, '');

  let rawOrigin: string | undefined;
  let rawDestination: string | undefined;

  // Pattern 1: "from [start] to [end]"
  const fromToMatch = sanitized.match(/(?:from\s+)(.+?)\s+(?:to|towards|until|->|-)\s+(.+)/i);
  if (fromToMatch) {
    rawOrigin = fromToMatch[1];
    rawDestination = fromToMatch[2];
  } else {
    // Pattern 2: "[start] to [end]" or "[start] -> [end]"
    const splitMatch = sanitized.match(/(.+?)\s+(?:to|towards|until|->)\s+(.+)/i);
    if (splitMatch) {
      rawOrigin = splitMatch[1].replace(/^from\s+/i, '');
      rawDestination = splitMatch[2];
    } else {
      // Pattern 3: Explicit destination keywords: "destination [end]" or "ending at [end]"
      const destMatch = sanitized.match(/(?:destination|ending at|arriving in|to)\s+(.+)/i);
      if (destMatch) {
        rawDestination = destMatch[1];
      } else {
        // Pattern 4: Explicit origin keywords: "start [start]" or "from [start]"
        const origMatch = sanitized.match(/(?:origin|start at|starting from|from)\s+(.+)/i);
        if (origMatch) {
          rawOrigin = origMatch[1];
        } else {
          // Fallback: single city spoken (could be destination or corridor search)
          rawDestination = sanitized;
        }
      }
    }
  }

  const detectedOrigin = rawOrigin ? normalizeCityName(rawOrigin) : undefined;
  const detectedDestination = rawDestination ? normalizeCityName(rawDestination) : undefined;

  // Now match against available city pairs
  // Priority 1: Exact origin AND destination match
  if (detectedOrigin && detectedDestination) {
    const directMatch = availablePairs.find(
      p =>
        p.origin.toLowerCase().includes(detectedOrigin.toLowerCase()) &&
        p.destination.toLowerCase().includes(detectedDestination.toLowerCase())
    );
    if (directMatch) {
      return {
        rawTranscript: trimmed,
        detectedOrigin,
        detectedDestination,
        matchedPairId: directMatch.id,
        matchedPair: directMatch,
        confidence: 'high',
        message: `Route found: ${directMatch.origin} → ${directMatch.destination} (${directMatch.typicalDistanceKm} km)`,
      };
    }

    // Check reverse corridor (e.g. user said "Mysuru to Bengaluru")
    const reverseMatch = availablePairs.find(
      p =>
        p.origin.toLowerCase().includes(detectedDestination.toLowerCase()) &&
        p.destination.toLowerCase().includes(detectedOrigin.toLowerCase())
    );
    if (reverseMatch) {
      return {
        rawTranscript: trimmed,
        detectedOrigin,
        detectedDestination,
        matchedPairId: reverseMatch.id,
        matchedPair: reverseMatch,
        confidence: 'high',
        message: `Corridor matched: ${reverseMatch.origin} ↔ ${reverseMatch.destination} (${reverseMatch.typicalDistanceKm} km)`,
      };
    }
  }

  // Priority 2: Destination match
  if (detectedDestination) {
    const destMatch = availablePairs.find(p =>
      p.destination.toLowerCase().includes(detectedDestination.toLowerCase())
    );
    if (destMatch) {
      return {
        rawTranscript: trimmed,
        detectedOrigin: destMatch.origin,
        detectedDestination: destMatch.destination,
        matchedPairId: destMatch.id,
        matchedPair: destMatch,
        confidence: 'medium',
        message: `Corridor selected towards ${destMatch.destination}: ${destMatch.origin} → ${destMatch.destination}`,
      };
    }

    // Check if what they said as destination matches origin of a corridor
    const originFallback = availablePairs.find(p =>
      p.origin.toLowerCase().includes(detectedDestination.toLowerCase())
    );
    if (originFallback) {
      return {
        rawTranscript: trimmed,
        detectedOrigin: originFallback.origin,
        detectedDestination: originFallback.destination,
        matchedPairId: originFallback.id,
        matchedPair: originFallback,
        confidence: 'medium',
        message: `Corridor starting at ${originFallback.origin}: ${originFallback.origin} → ${originFallback.destination}`,
      };
    }
  }

  // Priority 3: Origin match
  if (detectedOrigin) {
    const origMatch = availablePairs.find(p =>
      p.origin.toLowerCase().includes(detectedOrigin.toLowerCase())
    );
    if (origMatch) {
      return {
        rawTranscript: trimmed,
        detectedOrigin: origMatch.origin,
        detectedDestination: origMatch.destination,
        matchedPairId: origMatch.id,
        matchedPair: origMatch,
        confidence: 'medium',
        message: `Corridor starting from ${origMatch.origin}: ${origMatch.origin} → ${origMatch.destination}`,
      };
    }
  }

  // Substring search on entire transcript
  const searchMatch = availablePairs.find(
    p =>
      sanitized.includes(p.origin.toLowerCase()) ||
      sanitized.includes(p.destination.toLowerCase())
  );
  if (searchMatch) {
    return {
      rawTranscript: trimmed,
      detectedOrigin: searchMatch.origin,
      detectedDestination: searchMatch.destination,
      matchedPairId: searchMatch.id,
      matchedPair: searchMatch,
      confidence: 'medium',
      message: `Matched corridor: ${searchMatch.origin} → ${searchMatch.destination}`,
    };
  }

  return {
    rawTranscript: trimmed,
    detectedOrigin,
    detectedDestination,
    confidence: 'low',
    message: `Heard "${trimmed}". Try saying "Bengaluru to Mysuru" or "Delhi to Jaipur".`,
  };
}
