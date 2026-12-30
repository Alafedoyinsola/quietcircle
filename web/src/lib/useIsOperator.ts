import type { Address } from 'viem';
import { useReadContract } from 'wagmi';

import { demoUSDAbi } from '../contracts/DemoUSD';
import { DEMOUSD } from './config';

/** Whether QuietCircle may collect dUSD from this wallet. A deposit is pulled when joining, so it is needed first. */
export function useIsOperator(account: Address, circle: Address) {
  const result = useReadContract({
    address: DEMOUSD,
    abi: demoUSDAbi,
    functionName: 'isOperator',
    args: [account, circle],
    query: { enabled: DEMOUSD !== undefined },
  });
  return result.data === true;
}
