import raw from './sample-data.json';
import { parseTripData } from '../lib/parse';
import type { TripData } from '../types';

const parsed = parseTripData(raw);
if (parsed === null) {
  throw new Error('src/data/sample-data.json does not match the expected shape.');
}

/** The validated sample data the app starts from. */
export const sampleTrip: TripData = parsed;
