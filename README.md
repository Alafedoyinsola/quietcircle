# QuietCircle

**Private rotating savings circles with a portable, encrypted credit record, on BNB Chain with Zama FHE.**

Hundreds of millions of people save through rotating savings circles: _ajo_ and _esusu_ in West
Africa, _tandas_ in Latin America, _chit funds_ in India, _hui_ in China. Every member pays the
same amount each round and one member takes the whole pot. They run on trust and group chats:
organizers vanish with the money, and a good saving history is stuck inside one group.

On a normal blockchain the trust problem goes away, but everyone could see who paid what, who was
short and who received how much. QuietCircle keeps that private with fully homomorphic encryption
(FHE): the contract checks and moves encrypted amounts without ever seeing them.

**Live app: <https://alafedoyinsola.github.io/quietcircle/>** (BNB Smart Chain testnet; needs a
browser wallet such as MetaMask and a little test BNB for gas).

Built for the [BNB Privacy Hackathon](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon),
Zama track: Confidential Onchain Finance.

## How it works

1. **Create.** An organizer creates a circle with an _encrypted_ per-round contribution and a
   round length. They are member #1 and receive the first pot.
2. **Join.** Members join directly, or, if the circle checks the Credit Passport, ask to join.
3. **Contribute.** Each round, every member calls `contribute`. The contract pulls the encrypted
   contribution from their confidential token balance (ERC-7984). If a balance is short, the token
   moves an encrypted zero instead of reverting, so nobody else learns the payment was short.
4. **Pay out.** When everyone has paid or the round deadline passes, anyone can call `closeRound`.
   The encrypted pot goes to that round's recipient. Rounds rotate in join order.
5. **Credit Passport.** Every full, on-time payment adds 1 to the member's _encrypted_ on-time
   count. When applying to a new circle, the organizer can decrypt exactly one bit: "missed at
   most N of their past rounds". Members can also share that bit with anyone, e.g. a lender,
   with `sharePassport`.

## Privacy model

| Data                                              | Visibility | Who can decrypt                            |
| ------------------------------------------------- | ---------- | ------------------------------------------ |
| Contribution amount                               | Encrypted  | Circle members                             |
| Pot and each payout                               | Encrypted  | The recipient, through their token balance |
| Whether a payment was full or short               | Encrypted  | That member only                           |
| On-time count (Credit Passport)                   | Encrypted  | That member only                           |
| Passport bit "missed ≤ N rounds"                  | Encrypted  | The member and the one viewer they chose   |
| Member addresses, payout order, round timing      | Public     | Everyone                                   |
| Whether a member _called_ `contribute` in a round | Public     | Everyone                                   |
| Rounds each address has been due                  | Public     | Everyone                                   |

**Known limits, stated honestly:**

- A member who never calls `contribute` is visibly late. Only _short_ payments are hidden.
- In a tiny circle, a recipient who knows the contribution can work out how many members paid in
  full from the pot size, but not which ones.
- Demo token amounts from the faucet are public (plaintext mint). Circle amounts never are.
- The Passport proves history inside this contract only. Default protection (collateral) is not
  built yet: the Passport is the deterrent.

## Contracts

- [`contracts/QuietCircle.sol`](contracts/QuietCircle.sol): circles, rounds, payouts, Credit Passport.
- [`contracts/DemoUSD.sol`](contracts/DemoUSD.sol): **testnet-only** confidential stablecoin
  (ERC-7984, OpenZeppelin) with a capped public faucet, so anyone can try the app.

Stack: Solidity 0.8.27, `@fhevm/solidity` 0.14, OpenZeppelin Confidential Contracts 0.5,
Hardhat 3 with `@fhevm/hardhat-plugin-v3`.

## Run locally

Requires Node.js 22.23.4 or later.

```sh
npm install
npm run compile
npm test
```

The tests run on Hardhat's local FHE mock and cover: a full 3-member circle, a hidden short
payment, closing a round after the deadline, the Credit Passport (organizer sees one bit, others
see nothing), and membership and round rules.

## Deploy to BNB Smart Chain testnet

```sh
npx hardhat keystore set BSC_TESTNET_RPC_URL
npx hardhat keystore set BSC_TESTNET_PRIVATE_KEY
npm run deploy:bscTestnet
```

Use a throwaway testnet wallet funded from a BSC testnet faucet. Never use a key that holds real
funds.

## Web app

[`web/`](web) is a React + Vite app using wagmi and the Zama SDK (`@zama-fhe/react-sdk` 3.9).
It encrypts the contribution in the browser before it is sent, and decrypts values only when the
user clicks Decrypt (the first time, the wallet signs one decryption permit scoped to the
QuietCircle and dUSD contracts only). It talks to Zama's
public testnet relayer directly: no server and no API key.

Screens: connect wallet, faucet and confidential balance, allow QuietCircle as token operator,
list and create circles, circle detail (join or ask to join, start, contribute, pay out,
organizer reviews Passport bits and approves), and Credit Passport (your on-time count, share a
proof, check a proof shared with you).

```sh
cd web
npm install
cp .env.example .env   # then paste the two deployed addresses
npm run dev
```

The live site is deployed to GitHub Pages by
[`.github/workflows/pages.yml`](.github/workflows/pages.yml) on every push to `main` that changes
`web/`. GitHub Pages cannot send the COOP/COEP headers, so there the Zama SDK runs its encryption
single-threaded (a little slower); `npm run dev` and `npm run preview` send the headers.

After changing the contracts, run `node scripts/export-abi.cjs` from the root to refresh the
ABIs the app uses.

## Deployed contracts (BNB Smart Chain testnet, chain 97)

| Contract       | Address                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| QuietCircle    | [`0x0FC421Ee1a3A598983832996B12C0042ea99D77A`](https://testnet.bscscan.com/address/0x0FC421Ee1a3A598983832996B12C0042ea99D77A) |
| DemoUSD (dUSD) | [`0xBC24fb9f338001d3D53Cd64192c95185349d06e7`](https://testnet.bscscan.com/address/0xBC24fb9f338001d3D53Cd64192c95185349d06e7) |

## Status

- [x] Contracts and tests (local FHE mock)
- [x] Deployment on BSC testnet
- [x] Web app, tested end to end on BSC testnet with two wallets: faucet, operator approval,
      create, join, start, encrypted contributions, round 1 payout (the pot arrived in the
      recipient's balance), and a Credit Passport proof shared and decrypted as "yes"
- [x] Live on GitHub Pages
- [x] Organizer approval with a Passport check on testnet: the applicant asked to join, the
      organizer decrypted one encrypted "yes" (missed ≤ 0 rounds) and approved; before joining,
      the applicant could not see the contribution amount
- [x] Short payment on testnet: a member with 600 dUSD contributed to a 10,000 dUSD circle. The
      transaction went through and showed "contributed" to everyone; only the payer decrypted
      "short", and their balance stayed 600 dUSD (an encrypted zero moved)
- [x] Late payment and final round on testnet: after the deadline the contract rejects
      `contribute` with `RoundOver`; anyone could close the final round, the circle finished,
      and an empty pot moved nothing
- [x] [Demo video](https://youtu.be/cvOEBKKe3sM) and
      [X thread](https://x.com/DeeExchang17812/status/2134633776701423860)

## License

BSD-3-Clause-Clear (from the Zama template). See [LICENSE](LICENSE).
