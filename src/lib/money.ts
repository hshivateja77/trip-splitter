/** All money is handled as integer paise. Percentages are handled as integer hundredths of a percent. */

export const MAX_AMOUNT_PAISE = 100_000_000; // ₹10,00,000
export const PERCENT_TOTAL = 10_000; // 100.00% in hundredths

export type DecimalParse =
  | { kind: 'empty' }
  | { kind: 'invalid' }
  | { kind: 'too-many-decimals'; negative: boolean }
  | { kind: 'ok'; value: number };

const DECIMAL_PATTERN = /^(-?)(\d*)(?:\.(\d*))?$/;

/**
 * Parses user text such as "1250.5" into an integer scaled by 10^decimals (125050 for decimals = 2)
 * using string handling only, so floating point never touches the value.
 */
export function parseDecimal(raw: string, decimals = 2): DecimalParse {
  const text = raw.trim();
  if (text === '') return { kind: 'empty' };

  const match = DECIMAL_PATTERN.exec(text);
  if (!match) return { kind: 'invalid' };

  const negative = match[1] === '-';
  const whole = match[2] ?? '';
  const fraction = match[3] ?? '';
  if (whole === '' && fraction === '') return { kind: 'invalid' };
  if (fraction.length > decimals) return { kind: 'too-many-decimals', negative };

  const scale = 10 ** decimals;
  const magnitude = Number(whole === '' ? '0' : whole) * scale + Number(fraction.padEnd(decimals, '0'));
  return { kind: 'ok', value: negative && magnitude !== 0 ? -magnitude : magnitude };
}

/** ₹1,00,000.00 style (Indian digit grouping). Negative values get a leading minus. */
export function formatINR(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const absolute = Math.abs(paise);
  const rupees = String(Math.floor(absolute / 100));
  const remainder = String(absolute % 100).padStart(2, '0');

  const lastThree = rupees.slice(-3);
  const leading = rupees.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const grouped = leading === '' ? lastThree : `${leading},${lastThree}`;
  return `${sign}₹${grouped}.${remainder}`;
}

/** 3333 -> "33.33%", 5000 -> "50%", 1250 -> "12.5%". */
export function formatPercent(hundredths: number): string {
  const text = (hundredths / 100).toFixed(2).replace(/\.?0+$/, '');
  return `${text}%`;
}

/** Percent as stored on an expense (e.g. 33.33) to integer hundredths (3333). */
export function toHundredths(percent: number): number {
  return Math.round(percent * 100);
}
