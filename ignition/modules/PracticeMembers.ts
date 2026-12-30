import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

/**
 * Deploys the practice members (testnet demo only) for the QuietCircle that is already live, which
 * does not change. Put the printed address in VITE_PRACTICE_ADDRESS to show them in the app.
 */
export default buildModule('PracticeMembersModule', (m) => {
  const quietCircle = m.contractAt(
    'QuietCircle',
    m.getParameter('quietCircle', '0xb146F808ADbc4E985D187DD312CD744C255621ED'),
  );
  const practiceMembers = m.contract('PracticeMembers', [quietCircle]);

  return { practiceMembers };
});
