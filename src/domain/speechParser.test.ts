import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVoiceTripInput, normalizeCityName } from './speechParser';
import { ROUTE_CITY_PAIRS } from '../data/routes';

test('normalizeCityName handles common Indian city aliases and colloquial names', () => {
  assert.equal(normalizeCityName('bangalore'), 'Bengaluru');
  assert.equal(normalizeCityName('Bombay'), 'Mumbai');
  assert.equal(normalizeCityName('Poona'), 'Pune');
  assert.equal(normalizeCityName('Madras'), 'Chennai');
  assert.equal(normalizeCityName('Puducherry'), 'Pondicherry');
  assert.equal(normalizeCityName('Madikeri'), 'Coorg (Madikeri)');
  assert.equal(normalizeCityName('New Delhi'), 'Delhi');
});

test('parseVoiceTripInput parses compound origin and destination "Bengaluru to Mysuru"', () => {
  const result = parseVoiceTripInput('Bengaluru to Mysuru', ROUTE_CITY_PAIRS);
  assert.equal(result.confidence, 'high');
  assert.equal(result.matchedPairId, 'blr-mys');
  assert.equal(result.detectedOrigin, 'Bengaluru');
  assert.equal(result.detectedDestination, 'Mysuru');
});

test('parseVoiceTripInput parses "from Delhi to Jaipur" with conversational preamble', () => {
  const result = parseVoiceTripInput('Please navigate from Delhi to Jaipur', ROUTE_CITY_PAIRS);
  assert.equal(result.confidence, 'high');
  assert.equal(result.matchedPairId, 'del-jai');
  assert.equal(result.detectedOrigin, 'Delhi');
  assert.equal(result.detectedDestination, 'Jaipur');
});

test('parseVoiceTripInput handles aliases in "Bombay to Pune"', () => {
  const result = parseVoiceTripInput('Bombay to Pune', ROUTE_CITY_PAIRS);
  assert.equal(result.confidence, 'high');
  assert.equal(result.matchedPairId, 'pnq-bom');
});

test('parseVoiceTripInput parses destination-only query "take me to Pondicherry"', () => {
  const result = parseVoiceTripInput('take me to Pondicherry', ROUTE_CITY_PAIRS);
  assert.equal(result.confidence, 'medium');
  assert.equal(result.matchedPairId, 'maa-pny');
  assert.equal(result.detectedDestination, 'Pondicherry');
});

test('parseVoiceTripInput parses "destination Chandigarh"', () => {
  const result = parseVoiceTripInput('destination Chandigarh', ROUTE_CITY_PAIRS);
  assert.equal(result.matchedPairId, 'del-ixc');
});

test('parseVoiceTripInput handles empty or unmatched transcripts cleanly', () => {
  const emptyRes = parseVoiceTripInput('', ROUTE_CITY_PAIRS);
  assert.equal(emptyRes.confidence, 'none');

  const unknownRes = parseVoiceTripInput('take me to London', ROUTE_CITY_PAIRS);
  assert.equal(unknownRes.confidence, 'low');
  assert.equal(unknownRes.matchedPairId, undefined);
});
