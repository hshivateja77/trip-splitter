import { PERCENT_TOTAL, toHundredths } from './money';
import type { Member, Split } from '../types';

export interface WeightedMember {
  id: string;
  weight: number;
}

/**
 * Splits `total` paise in proportion to `weights` without losing or inventing a paisa.
 *
 * Rounding rule (used for every split type): each member first gets the floor of their
 * exact share; the paise left over are then handed out one each, in roster order
 * (the order of the trip's member list), to members whose weight is above zero.
 * So ₹100 between 3 people is ₹33.34 + ₹33.33 + ₹33.33.
 */
export function allocateByWeight(total: number, entries: readonly WeightedMember[]): Record<string, number> {
  const result: Record<string, number> = {};
  const totalWeight = entries.reduce((sum, entry) => sum + entry.weight, 0);
  if (totalWeight <= 0) {
    for (const entry of entries) result[entry.id] = 0;
    return result;
  }

  let assigned = 0;
  for (const entry of entries) {
    const numerator = total * entry.weight;
    const share = (numerator - (numerator % totalWeight)) / totalWeight; // exact integer division
    result[entry.id] = share;
    assigned += share;
  }

  let leftover = total - assigned;
  for (const entry of entries) {
    if (leftover === 0) break;
    if (entry.weight > 0) {
      result[entry.id] = (result[entry.id] ?? 0) + 1;
      leftover -= 1;
    }
  }
  return result;
}

/** Each member's share of an expense, in paise. Only members who take part appear in the result. */
export function computeShares(amount: number, split: Split, members: readonly Member[]): Record<string, number> {
  switch (split.type) {
    case 'equal': {
      const chosen = new Set(split.memberIds);
      const entries = members.filter((m) => chosen.has(m.id)).map((m) => ({ id: m.id, weight: 1 }));
      return allocateByWeight(amount, entries);
    }
    case 'percent': {
      const entries = members
        .filter((m) => m.id in split.shares)
        .map((m) => ({ id: m.id, weight: toHundredths(split.shares[m.id] ?? 0) }));
      return allocateByWeight(amount, entries);
    }
    case 'exact':
      return { ...split.shares };
  }
}

/** True when the split can be applied to the amount without leaving anything unassigned. */
export function isSplitConsistent(amount: number, split: Split, members: readonly Member[]): boolean {
  const known = new Set(members.map((m) => m.id));
  switch (split.type) {
    case 'equal':
      return split.memberIds.length > 0 && split.memberIds.every((id) => known.has(id));
    case 'exact': {
      const entries = Object.entries(split.shares);
      return (
        entries.every(([id, paise]) => known.has(id) && Number.isInteger(paise) && paise >= 0) &&
        entries.reduce((sum, [, paise]) => sum + paise, 0) === amount
      );
    }
    case 'percent': {
      const entries = Object.entries(split.shares);
      const hundredths = entries.map(([, percent]) => toHundredths(percent));
      return (
        entries.every(([id, percent], index) => {
          const value = hundredths[index] ?? -1;
          return known.has(id) && value >= 0 && value <= PERCENT_TOTAL && Math.abs(percent * 100 - value) < 1e-6;
        }) && hundredths.reduce((sum, value) => sum + value, 0) === PERCENT_TOTAL
      );
    }
  }
}

/** Human readable summary used in the table, e.g. "Equally, 4 people". */
export function describeSplit(split: Split): string {
  const count = split.type === 'equal' ? split.memberIds.length : Object.keys(split.shares).length;
  const people = `${count} ${count === 1 ? 'person' : 'people'}`;
  switch (split.type) {
    case 'equal':
      return `Equally, ${people}`;
    case 'exact':
      return `Exact amounts, ${people}`;
    case 'percent':
      return `Percentages, ${people}`;
  }
}
