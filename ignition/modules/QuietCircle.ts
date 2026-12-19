import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

/** Deploys the demo confidential stablecoin (with faucet) and the QuietCircle contract. */
export default buildModule('QuietCircleModule', (m) => {
  const demoUsd = m.contract('DemoUSD');
  const quietCircle = m.contract('QuietCircle', [demoUsd]);

  return { demoUsd, quietCircle };
});
