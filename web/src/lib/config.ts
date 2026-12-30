import { createConfig as createZamaConfig } from '@zama-fhe/react-sdk/wagmi';
import { indexedDBStorage } from '@zama-fhe/sdk';
import { bscTestnet as fheBscTestnet } from '@zama-fhe/sdk/chains';
import { web } from '@zama-fhe/sdk/web';
import { type Address, getAddress, isAddress } from 'viem';
import { bscTestnet } from 'viem/chains';
import { createConfig, http } from 'wagmi';
import { injected } from 'wagmi/connectors';

function envAddress(name: string, value: string | undefined): Address | undefined {
  if (!value || !isAddress(value) || /^0x0{40}$/i.test(value)) {
    console.warn(`${name} is not set: copy web/.env.example to web/.env and add the deployed address.`);
    return undefined;
  }
  return getAddress(value);
}

export const QUIETCIRCLE = envAddress('VITE_QUIETCIRCLE_ADDRESS', import.meta.env.VITE_QUIETCIRCLE_ADDRESS);
export const DEMOUSD = envAddress('VITE_DEMOUSD_ADDRESS', import.meta.env.VITE_DEMOUSD_ADDRESS);
/** Practice members are optional: without an address, the app does not show them. */
export const PRACTICE = import.meta.env.VITE_PRACTICE_ADDRESS
  ? envAddress('VITE_PRACTICE_ADDRESS', import.meta.env.VITE_PRACTICE_ADDRESS)
  : undefined;
export const CHAIN = bscTestnet;
export const EXPLORER = 'https://testnet.bscscan.com';
export const DECIMALS = 6;

const rpcUrl: string = import.meta.env.VITE_BSC_TESTNET_RPC_URL || bscTestnet.rpcUrls.default.http[0];

export const wagmiConfig = createConfig({
  chains: [bscTestnet],
  connectors: [injected()],
  transports: { [bscTestnet.id]: http(rpcUrl) },
  // Don't restore a saved connection on reload. A restored connection can keep a connector
  // without methods, which made transactions fail with "connector.getChainId is not a function".
  // Users click Connect after each reload instead.
  storage: null,
  // Only the injected connector above; skip auto-discovered (EIP-6963) duplicates of MetaMask.
  multiInjectedProviderDiscovery: false,
});

// The public Zama testnet relayer needs no API key, so the browser talks to it directly.
export const zamaConfig = createZamaConfig({
  wagmiConfig,
  chains: [fheBscTestnet],
  relayers: { [bscTestnet.id]: web() },
  storage: indexedDBStorage,
  permitStorage: indexedDBStorage,
});
