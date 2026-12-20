import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

/**
 * Redeploys QuietCircle (security review fixes, Dec 2026) against the existing DemoUSD, so demo
 * balances carry over. Members re-approve the new QuietCircle as an operator in the app.
 */
export default buildModule('QuietCircleV2Module', (m) => {
  const demoUsd = m.contractAt('DemoUSD', m.getParameter('demoUsd', '0xBC24fb9f338001d3D53Cd64192c95185349d06e7'));
  const quietCircle = m.contract('QuietCircle', [demoUsd]);

  return { demoUsd, quietCircle };
});
