// Copies contract ABIs from Hardhat artifacts into the web app. Run: node scripts/export-abi.cjs
const fs = require('fs');
for (const [name, file] of [
  ['QuietCircle', 'contracts/QuietCircle.sol/QuietCircle.json'],
  ['DemoUSD', 'contracts/DemoUSD.sol/DemoUSD.json'],
  ['PracticeMembers', 'contracts/PracticeMembers.sol/PracticeMembers.json'],
]) {
  const abi = JSON.parse(fs.readFileSync('artifacts/' + file, 'utf8')).abi;
  const varName = name[0].toLowerCase() + name.slice(1) + 'Abi';
  fs.writeFileSync(
    'web/src/contracts/' + name + '.ts',
    '// Generated from Hardhat artifacts. Re-run scripts/export-abi.cjs after changing the contracts.\n' +
      'export const ' + varName + ' = ' + JSON.stringify(abi, null, 2) + ' as const;\n',
  );
}
