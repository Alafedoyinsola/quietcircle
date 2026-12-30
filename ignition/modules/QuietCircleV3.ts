import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

/**
 * Deploys QuietCircle with deposits (Jan 2027) and its practice members, against the existing DemoUSD,
 * so demo balances carry over. Members approve the new QuietCircle as an operator in the app.
 */
export default buildModule('QuietCircleV3Module', (m) => {
  const demoUsd = m.contractAt('DemoUSD', m.getParameter('demoUsd', '0xBC24fb9f338001d3D53Cd64192c95185349d06e7'));
  const quietCircle = m.contract('QuietCircle', [demoUsd]);
  const practiceMembers = m.contract('PracticeMembers', [quietCircle]);

  return { demoUsd, quietCircle, practiceMembers };
});
