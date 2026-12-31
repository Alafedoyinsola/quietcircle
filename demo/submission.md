# QuietCircle: HackQuest submission (BNB Privacy Hackathon, Zama track)

## Links (all four are required)

- Project codebase: https://github.com/Alafedoyinsola/quietcircle
- App website: https://alafedoyinsola.github.io/quietcircle/
- Video pitch: https://youtu.be/OL9e-mgVL1s
- X post: https://x.com/DeeExchang17812/status/2138389939288957208

Contracts on BNB Smart Chain testnet:

- QuietCircle: `0x1113aDb7a04f0587CF486316D33B32794bc5D33a`
- PracticeMembers: `0x1940334A51F3607fa448a406453c8Ca8AD37019A`
- DemoUSD (dUSD): `0xBC24fb9f338001d3D53Cd64192c95185349d06e7`

## Project name

QuietCircle

## Tagline

Private savings circles on BNB Chain, and a credit record only you can read.

## Track

Zama: Confidential Onchain Finance

## Description

**Prove you always pay, without showing what you pay.**

Hundreds of millions of people save in rotating circles: ajo and esusu in West Africa, tandas in Latin
America, chit funds in India. Everyone pays in each round and one member takes the pot. They run on
trust: someone can take an early pot and vanish, and years of paying on time leave no record to show a
lender, a landlord or a new group. A normal blockchain fixes the trust but publishes everyone's income,
shortfalls and payouts.

QuietCircle keeps the rules public and the numbers private, using Zama FHE on BNB Chain.

**Try it in one minute, no wallet needed:** the front page has a click-through circle. Switch who is
looking and see that only the member who paid short can tell.

- **Credit Passport.** Every full, on-time payment adds to an encrypted counter only the member can read.
  They can prove one fact, such as "I never missed a round", to a wallet they choose, which decrypts a
  single yes or no. Organizers can require it before approving someone. A brand-new wallet cannot pass.
- **Encrypted deposits.** An organizer can ask everyone to lock a deposit worth 1 to 11 rounds. If a member
  skips or pays short, the deposit fills the pot. What is left stays encrypted and comes back at the end.
  With a deposit for every later round, taking the first pot and leaving gains nothing.
- **Private payments.** The contribution is encrypted in the browser and paid in an ERC-7984 confidential
  stablecoin. If a balance is short, an encrypted zero moves instead and nobody else can tell.
- **Fair payouts.** The organizer is paid last. A member who misses more than their deposit covers, up to
  their turn, forfeits the pot, and that round's payments go back to the people who paid.
- **Practice members.** Simulated, clearly labelled testnet members, so one person with one wallet can play a
  whole circle.

Public: who is in, the payout order, deadlines, how many rounds a deposit covers, and who pressed
Contribute. Private: contribution amounts, the pot, payouts, shortfalls, what is left of a deposit, and
on-time records.

## How it uses Zama

- Encrypted types (euint64, euint32, ebool) for amounts, pots, deposits and Passport counters.
- FHE.eq, ge, and, or and select decide on ciphertexts whether a payment was full, whether a deposit covers it
  and whether a pot is earned. The same transfers run either way, so the outcome does not leak.
- Access control (FHE.allow, allowThis, allowTransient) makes each value decryptable only by the right people.
- OpenZeppelin Confidential Contracts ERC-7984 token, with operator approval for deposits and contributions.
- Zama's SDK in the browser for input encryption and user decryption, scoped to the app's two contracts.
- Closing a round for the maximum of 12 members stays within Zama's per-transaction computation limit, and
  is tested.

## Tech stack

Solidity, Zama FHEVM (@fhevm/solidity), OpenZeppelin Confidential Contracts (ERC-7984), Hardhat 3, React,
Vite, TypeScript, wagmi, viem, @zama-fhe/react-sdk. Deployed on BNB Smart Chain testnet; front end on GitHub
Pages, with no backend and no API keys.

## Status

Live on BNB Smart Chain testnet. 32 contract tests pass in CI, including one that plays the front-page demo's
story on the real contracts and checks every private value. A security review in December found four
problems; each is fixed and has a regression test.

The previous version was played on testnet with two real wallets: faucet, create, join, contributions,
payouts, a short payment, a late round, and a Credit Passport proof.

The current version, with deposits, was played to the end on testnet with a real wallet (MetaMask, on the
live site): three rounds, the deposit taken back, and a Credit Passport proof that a second account
decrypted as "yes".

**Known limits:** a member who never presses Contribute is visibly late; only short payments are hidden. A
deposit protects only the rounds it covers. There is no identity check, so someone could build a record
between their own wallets.

## X post (posted 30 Dec 2026)

1/ Prove you always pay, without showing what you pay.
QuietCircle: private savings circles on @BNBCHAIN, built with @zama FHE. Try it now, no wallet needed:
https://alafedoyinsola.github.io/quietcircle/ 🧵

2/ Ajo, esusu, tandas, chit funds: hundreds of millions of people save in circles. But someone can take an
early pot and vanish, and years of paying on time leave no record.

3/ New: encrypted deposits. Miss a payment and your deposit fills the pot. Nobody else sees how much is left.
Cover every later round, and taking the first pot and running gains nothing.

4/ Credit Passport: prove "I never missed a round" to a lender, a landlord or a new circle. They decrypt one
yes or no. Never your amounts, never your history.

5/ Rules public, numbers private. The contract checks and moves encrypted amounts without ever seeing them.
Demo: https://youtu.be/OL9e-mgVL1s
Code: https://github.com/Alafedoyinsola/quietcircle
#BNBPrivacyHackathon
