# QuietCircle: HackQuest submission (BNB Privacy Hackathon, Zama track)

## Links (all four are required)

- Project codebase: https://github.com/Alafedoyinsola/quietcircle
- App website: https://alafedoyinsola.github.io/quietcircle/
- Video pitch: https://youtu.be/cvOEBKKe3sM
- X post: https://x.com/DeeExchang17812/status/2134633776701423860

## Project name

QuietCircle

## Tagline

Private rotating savings circles on BNB Chain. Nobody can see who paid what.

## Track

Zama: Confidential Onchain Finance

## Description

Hundreds of millions of people save in rotating savings circles: ajo and esusu in West Africa, tandas
in Latin America, chit funds in India. Everyone pays in each round and one member takes the whole pot.
They run on trust: organizers can vanish with the pot, and years of on-time payments leave no record
you can take to a lender, landlord or new group.

A normal blockchain fixes the trust problem but publishes everyone's income, shortfalls and payouts
forever. QuietCircle keeps the rules public and the numbers private, using Zama FHE on BNB Chain.

- Create or join a circle. The contribution amount is encrypted in the browser before it is sent;
  only members can decrypt it.
- Contribute each round with an ERC-7984 confidential stablecoin (dUSD). The contract pulls exactly
  the encrypted amount. If a balance is short, an encrypted zero moves instead and nobody else can
  tell.
- Once everyone has paid, or the deadline passes, anyone can pay out. The encrypted pot goes to the
  next member in line, who alone can decrypt it. The organizer is paid last, and anyone who skipped or
  short-paid a round gets no pot: those payments go back to the people who paid, and nobody can tell
  a short payment caused it.
- Credit Passport: each member's on-time record stays encrypted. A member can prove one fact, such as
  "I missed at most 0 rounds" (a brand-new wallet can't pass), to any wallet they choose, who decrypts a single yes or no. Organizers
  can require a passport check before approving someone, and see only one encrypted yes/no per
  applicant.

Public: who is in, the payout order, deadlines and who pressed Contribute. Private: contribution
amounts, the pot, payouts, shortfalls and on-time records.

## How it uses Zama

- Encrypted types (euint64, euint32, ebool) for amounts, the pot and passport counters.
- FHE.eq / FHE.ge / FHE.select for "paid in full", short-payment handling and passport checks, all
  computed on ciphertexts.
- ACL (FHE.allow, allowThis, allowTransient) so each value is decryptable only by the right people.
- OpenZeppelin Confidential Contracts ERC-7984 token with operator approval for contributions.
- Zama relayer SDK in the browser for input encryption and user decryption, scoped to the app's two
  contracts.

## Tech stack

Solidity, Zama FHEVM (@fhevm/solidity), OpenZeppelin Confidential Contracts (ERC-7984), Hardhat 3,
React, Vite, TypeScript, wagmi, viem, @zama-fhe/react-sdk. Deployed on BNB Smart Chain testnet; front
end on GitHub Pages, with no backend and no API keys.

## Status

Tested end to end on BNB Smart Chain testnet with two wallets: faucet, operator approval, create,
join, start, contributions, payout and decryption, and a shared Credit Passport proof. Contract tests
pass in CI. Not yet tested on testnet: the final round of a circle, a short or late payment, and
organizer approval with a passport check.

## X post (draft thread)

1/ Meet QuietCircle: private savings circles on @BNBCHAIN, built with @zama FHE.
Ajo, esusu, tandas, chit funds: hundreds of millions save this way. Now onchain, and nobody can see
who paid what. 🧵

2/ Savings circles run on trust. Organizers can vanish with the pot, and years of paying on time
leave no record. A public blockchain fixes trust but exposes everyone's income and shortfalls.

3/ QuietCircle: rules public, numbers private. Contributions, the pot, payouts and shortfalls are all
encrypted. The contract computes on them without ever decrypting.

4/ Credit Passport: prove "I never missed a round" to a lender, landlord or new circle. They see one
encrypted yes or no, nothing else.

5/ Live on BNB testnet: https://alafedoyinsola.github.io/quietcircle/
Demo: https://youtu.be/cvOEBKKe3sM
Code: https://github.com/Alafedoyinsola/quietcircle
#BNBPrivacyHackathon
