import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { Hash } from 'viem';
import { waitForTransactionReceipt } from 'wagmi/actions';

import { wagmiConfig } from './config';
import { errorMessage } from './format';

export type TxState =
  | { status: 'idle' }
  | { status: 'pending'; label: string }
  | { status: 'done'; label: string; hash: Hash }
  | { status: 'error'; label: string; message: string };

/** Runs one transaction at a time, waits for the receipt, then refreshes on-chain reads. */
export function useTx() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<TxState>({ status: 'idle' });

  async function run(label: string, send: () => Promise<Hash>) {
    setState({ status: 'pending', label });
    try {
      const hash = await send();
      const receipt = await waitForTransactionReceipt(wagmiConfig, { hash });
      if (receipt.status !== 'success') throw new Error('Transaction reverted');
      setState({ status: 'done', label, hash });
      await queryClient.invalidateQueries();
      return true;
    } catch (error) {
      setState({ status: 'error', label, message: errorMessage(error) });
      return false;
    }
  }

  return { state, run, busy: state.status === 'pending' };
}
