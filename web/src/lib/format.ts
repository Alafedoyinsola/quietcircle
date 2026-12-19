import { formatUnits, parseUnits } from 'viem';

import { DECIMALS } from './config';

export const toUnits = (amount: string) => parseUnits(amount, DECIMALS);
export const fromUnits = (units: bigint) => formatUnits(units, DECIMALS);
export const short = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;

export function duration(seconds: number) {
  if (seconds % 86_400 === 0) return `${seconds / 86_400} day${seconds === 86_400 ? '' : 's'}`;
  if (seconds % 3_600 === 0) return `${seconds / 3_600} hour${seconds === 3_600 ? '' : 's'}`;
  return `${Math.round(seconds / 60)} min`;
}

export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const e = error as { shortMessage?: string; message?: string };
    if (e.shortMessage) return e.shortMessage;
    if (e.message) return e.message.split('\n')[0];
  }
  return String(error);
}
