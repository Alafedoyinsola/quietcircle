import { useZamaSDK } from '@zama-fhe/react-sdk';
import { useState } from 'react';
import type { Address, Hex } from 'viem';
import { useAccount } from 'wagmi';

import { DEMOUSD, QUIETCIRCLE } from './config';
import { errorMessage } from './format';

/** The only contracts the decryption permit covers. */
const PERMIT_CONTRACTS: Address[] = [QUIETCIRCLE, DEMOUSD].filter((a): a is Address => a !== undefined);

const RETRIES = 4;
const RETRY_DELAY_MS = 5_000;
const ZERO_HANDLE = /^0x0{64}$/;

export type Reveal<T> =
  | { status: 'hidden' }
  | { status: 'decrypting' }
  | { status: 'shown'; value: T }
  | { status: 'empty' }
  | { status: 'error'; message: string };

/**
 * Decrypts one encrypted handle for the connected user, only when they click.
 * The first decryption asks the wallet to sign one permit scoped to QuietCircle and dUSD only;
 * later ones reuse it.
 * A revealed value belongs to the wallet that decrypted it: switching accounts hides it again.
 */
export function useReveal<T extends bigint | boolean>() {
  const sdk = useZamaSDK();
  const { address } = useAccount();
  const [state, setState] = useState<{ owner?: Address; reveal: Reveal<T> }>({ reveal: { status: 'hidden' } });
  const reveal: Reveal<T> = state.owner === address ? state.reveal : { status: 'hidden' };
  const owner = address;
  const setReveal = (next: Reveal<T>) => setState({ owner, reveal: next });

  async function decrypt(handle: Hex | undefined, contractAddress: Address) {
    if (!handle || ZERO_HANDLE.test(handle)) {
      setReveal({ status: 'empty' });
      return;
    }
    if (!PERMIT_CONTRACTS.some((c) => c.toLowerCase() === contractAddress.toLowerCase())) {
      setReveal({ status: 'error', message: 'Not a QuietCircle contract' });
      return;
    }
    setReveal({ status: 'decrypting' });
    try {
      // Idempotent: prompts only if no stored permit covers exactly these contracts.
      await sdk.permits.grantPermit(PERMIT_CONTRACTS);
      // A value computed moments ago (a fresh Passport proof, a new pot) can take a short while to
      // reach Zama's decryption network, so the first attempts may fail: retry a few times.
      let result: Awaited<ReturnType<typeof sdk.decryption.decryptValues>> | undefined;
      for (let attempt = 1; ; attempt++) {
        try {
          result = await sdk.decryption.decryptValues([{ encryptedValue: handle, contractAddress }]);
          break;
        } catch (error) {
          if (attempt >= RETRIES) throw error;
          await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
        }
      }
      setReveal({ status: 'shown', value: result[handle] as T });
    } catch (error) {
      setReveal({ status: 'error', message: errorMessage(error) });
    }
  }

  return { reveal, decrypt, reset: () => setReveal({ status: 'hidden' }) };
}
