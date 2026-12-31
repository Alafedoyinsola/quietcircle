<img src="demo/images/logo.png" alt="QuietCircle logo" width="96" />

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
   round length. They are paid last: when the circle starts, the organizer moves to the end of
   the payout order.
2. **Join.** Members join directly, or, if the circle checks the Credit Passport, ask to join.
3. **Contribute.** Each round, every member calls `contribute`. The contract pulls the encrypted
   contribution from their confidential token balance (ERC-7984). If a balance is short, the token
   moves an encrypted zero instead of reverting, so nobody else learns the payment was short.
4. **Pay out.** When everyone has paid or the round deadline passes, anyone can call `closeRound`.
   The encrypted pot goes to that round's recipient, but only if they paid every round so far in
   full. If they skipped or short-paid a round, everyone who paid this round gets their own
   payment back. Whether a payment was short is checked under encryption (`FHE.select`) and the
   same transfers happen either way, so nobody learns why. Each round gets its full length from
   the moment the previous one closed.
5. **Credit Passport.** Every full, on-time payment adds 1 to the member's _encrypted_ on-time
   count (0-amount payments don't count). When applying to a new circle, the organizer can decrypt
   exactly one bit: "paid at least one round in full and missed at most N of their past rounds",
   so a brand-new wallet answers no. Members can also share that bit with anyone, e.g. a lender,
   with `sharePassport`.

## Deposits

The oldest way to break a savings circle is to take an early pot and stop paying. An organizer can ask
every member, themselves included, to lock a deposit worth 1 to 11 contributions when they join.

- **It covers missed payments.** If a member skips a round or pays short, one contribution moves from
  their deposit into the pot, so the recipient is not left short. For a short payment nobody else can
  tell: the same encrypted operations run either way.
- **It is not a free pass.** A covered round still counts as missed in the Credit Passport. Once the
  deposit is used up, another miss forfeits the member's pot.
- **An empty deposit cannot win.** If a member's balance was too low when they joined, an encrypted zero
  moves and the contract never pays them a pot. Only they can see why, and they can leave and rejoin.
- **It cannot be pulled out early.** Members can leave with their deposit until the circle starts, and
  take back what is left when it ends. When a pot is forfeited, deposit money returns to the deposit,
  not to a wallet, so two colluding members cannot free one.

With a deposit for every round after the first (2 rounds in a 3-member circle), taking the first pot
and leaving gains nothing: [`test/Deposits.ts`](test/Deposits.ts) checks that everyone ends exactly where
they began. A smaller deposit asks for less money up front and covers fewer missed rounds.

## Try it without a wallet

The front page of the app has a click-through circle that needs no wallet: play three rounds and switch who is
looking to see what each person can and cannot see. It is a simulation in the browser with made-up people.
`test/DemoModel.ts` plays the same story on the real contracts and checks that every private value matches. Beside it,
the page reads a real finished circle live from BSC testnet.

## Try it alone: practice members

A savings circle needs several people, which makes it hard to try. On testnet, an organizer can add
two **practice members** to their own circle and finish every round with one wallet: press
Contribute, let the practice members pay in, pay out, repeat.

They are simulated, and the app labels them "practice". Each one is a small contract
([`contracts/PracticeMembers.sol`](contracts/PracticeMembers.sol)) that uses QuietCircle the way a
person's wallet does, with no special rights. They get demo tokens from the public faucet, always
pay on time, and pay in full up to 1,000 dUSD per round. Only a circle's organizer can add them, and
only to a circle without a Passport check. A Passport record built with them is a demo record: the
contract cannot tell practice members from people.

## Privacy model

| Data                                                    | Visibility | Who can decrypt                            |
| ------------------------------------------------------- | ---------- | ------------------------------------------ |
| Contribution amount                                     | Encrypted  | Circle members                             |
| Pot and each payout                                     | Encrypted  | The recipient, through their token balance |
| Whether a payment was full or short                     | Encrypted  | That member only                           |
| What is left of a deposit                               | Encrypted  | That member only                           |
| On-time count (Credit Passport)                         | Encrypted  | That member only                           |
| Passport bit "missed ≤ N rounds"                        | Encrypted  | The member and the one viewer they chose   |
| Member addresses, payout order, round timing            | Public     | Everyone                                   |
| Whether a member _called_ `contribute` in a round       | Public     | Everyone                                   |
| Rounds a deposit covers, when it is locked or withdrawn | Public     | Everyone                                   |
| Rounds each address has been due                        | Public     | Everyone                                   |

**Known limits, stated honestly:**

- A member who never calls `contribute` is visibly late. Only _short_ payments are hidden.
- In a tiny circle, a recipient who knows the contribution can work out how many members paid in
  full from the pot size, but not which ones.
- Demo token amounts from the faucet are public (plaintext mint). Circle amounts never are.
- The Passport proves history inside this contract only.
- A deposit protects only the rounds it covers. A member whose turn has passed and whose deposit is
  used up can still stop paying; the Passport records it.

## Contracts

- [`contracts/QuietCircle.sol`](contracts/QuietCircle.sol): circles, rounds, payouts, Credit Passport.
- [`contracts/PracticeMembers.sol`](contracts/PracticeMembers.sol): **testnet-only** simulated members for
  trying a circle alone.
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
see nothing), membership and round rules, deposits, and closing a full 12-member round within Zama's
per-transaction limit.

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

| Contract        | Address                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| QuietCircle     | [`0x1113aDb7a04f0587CF486316D33B32794bc5D33a`](https://testnet.bscscan.com/address/0x1113aDb7a04f0587CF486316D33B32794bc5D33a) |
| PracticeMembers | [`0x1940334A51F3607fa448a406453c8Ca8AD37019A`](https://testnet.bscscan.com/address/0x1940334A51F3607fa448a406453c8Ca8AD37019A) |
| DemoUSD (dUSD)  | [`0xBC24fb9f338001d3D53Cd64192c95185349d06e7`](https://testnet.bscscan.com/address/0xBC24fb9f338001d3D53Cd64192c95185349d06e7) |

Two earlier QuietCircle deployments are kept only for their testnet history. [`0xb146F808ADbc4E985D187DD312CD744C255621ED`](https://testnet.bscscan.com/address/0xb146F808ADbc4E985D187DD312CD744C255621ED)
has no deposits; the finished circle on the front page was played on it. The first one,
[`0x0FC421Ee1a3A598983832996B12C0042ea99D77A`](https://testnet.bscscan.com/address/0x0FC421Ee1a3A598983832996B12C0042ea99D77A),
predates the security review below.

## Security review (December 2026)

A review of the contracts found four problems; each is fixed and has a regression test in
[`test/ReviewFixes.ts`](test/ReviewFixes.ts) that fails on the old contract.

| Problem                                                                                                                               | Fix                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| The organizer was paid first and could stop paying after taking the pot; any member could skip rounds and still collect at their turn | Organizer paid last; a recipient who skipped or short-paid a round forfeits the pot to the payers |
| Deadlines counted from the circle's start, so a late payout left the next round no time                                               | Each round's deadline counts from when the previous round closed                                  |
| A brand-new wallet passed a "missed at most 0 rounds" Passport check                                                                  | A proof only says yes after at least one round paid in full                                       |
| A perfect record could be built for free with a 0 dUSD circle between two own wallets                                                 | Only full, non-zero payments count                                                                |

Still open by design: someone can build a record with tiny real payments between their own
wallets (there is no identity check), and a shared Passport proof is a snapshot with no date.
Closing a round in a full 12-member circle costs up to about 10.7M gas with deposits, because every
payer gets an encrypted (possibly zero) refund transfer.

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
- [x] Security review fixes redeployed to BSC testnet (10 contract tests passing)
- [x] Fixed contract tested on BSC testnet with two wallets (Dec 20): the organizer was listed
      last in the payout order; a wallet with no history asked to join a "≤ 0 missed" circle and
      the organizer decrypted "no"; in a 1,000 dUSD circle the first recipient (900 dUSD) paid
      short, only they saw "short", they received no pot (balance still 900) and the organizer's
      1,000 was refunded (100 → 1,100); round 2 got a full hour after the late close, and the
      organizer, who paid every round in full, received the last pot (balance 1,100)
- [x] Deposits and practice members deployed to BSC testnet (32 contract tests passing). A full circle
      with a skipped round covered by a deposit was played through the app on a local fork of testnet
- [x] Current version, with deposits, played to the end on BSC testnet through the live site with
      MetaMask (Dec 31): three rounds with two practice members, deposit taken back, balance 1,600 dUSD
      before and after; the Passport read 3 of 3, and a second account decrypted only "yes" from the
      shared proof. Every payment was made; a skipped one has not been tried with MetaMask
- [x] [Demo video](https://youtu.be/OL9e-mgVL1s) and
      [X thread](https://x.com/DeeExchang17812/status/2138389939288957208)

## License

BSD-3-Clause-Clear (from the Zama template). See [LICENSE](LICENSE).
