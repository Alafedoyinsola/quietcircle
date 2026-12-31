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
  | { status: 'signing' }
  | { status: 'decrypting' }
  | { status: 'shown'; value: T }
  | { status: 'empty' }
  | { status: 'error'; message: string };

/**
 * Decrypts one encrypted handle for the connected user, only when they click.
 * The first decryption asks the wallet to sign one permit scoped to QuietCircle and dUSD only;
 * later ones reuse it.
 * A revealed value belongs to the wallet that decrypted it: switching accounts hides it again.
 * Pass the handle currently on chain as `current`: when it changes (a payment, payout or mint
 * made a new ciphertext), the old value is hidden instead of being shown as if it were current.
 */
export function useReveal<T extends bigint | boolean>(current?: Hex) {
  const sdk = useZamaSDK();
  const { address } = useAccount();
  const [state, setState] = useState<{ owner?: Address; handle?: Hex; reveal: Reveal<T> }>({
    reveal: { status: 'hidden' },
  });
  const stale = current !== undefined && state.handle !== undefined && state.handle !== current;
  const reveal: Reveal<T> = state.owner === address && !stale ? state.reveal : { status: 'hidden' };
  const owner = address;
  let decrypting: Hex | undefined;
  const setReveal = (next: Reveal<T>) => setState({ owner, handle: decrypting, reveal: next });

  async function decrypt(handle: Hex | undefined, contractAddress: Address) {
    decrypting = handle;
    if (!handle || ZERO_HANDLE.test(handle)) {
      setReveal({ status: 'empty' });
      return;
    }
    if (!PERMIT_CONTRACTS.some((c) => c.toLowerCase() === contractAddress.toLowerCase())) {
      setReveal({ status: 'error', message: 'Not a QuietCircle contract' });
      return;
    }
    setReveal({ status: 'signing' });
    try {
      // Idempotent: prompts only if no stored permit covers exactly these contracts.
      await sdk.permits.grantPermit(PERMIT_CONTRACTS);
      setReveal({ status: 'decrypting' });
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
