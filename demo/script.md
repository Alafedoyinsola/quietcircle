# QuietCircle demo video script

Target length: under 3 minutes (about 2 minutes 40 seconds). One narrator: male, warm, clear.
Each scene has its own audio file in [`audio/`](audio) (`01-hook.mp3` and so on), plus the full
narration in `audio/quietcircle-narration.mp3`. Record the screen to match each scene, then lay the
scene's audio over it. Each scene's start time and length are in [`audio/timings.txt`](audio/timings.txt).

Live app: https://alafedoyinsola.github.io/quietcircle/ ·
Code: https://github.com/Alafedoyinsola/quietcircle

---

## 1. Hook: what it is, in one breath

**On screen:** QuietCircle landing page. Big title text overlay:
"Private savings circles on BNB Chain".

> QuietCircle is a savings circle on BNB Chain where nobody can see who paid what.
> Friends pool money every round, one person takes the pot, and every amount stays encrypted,
> even while the smart contract checks it and moves it.

## 2. The problem

**On screen:** simple slide or B-roll: "Ajo · Esusu · Tanda · Chit fund · Hui", then two lines:
"Runs on trust" and "Your record stays in the group chat".

> Hundreds of millions of people save this way: ajo and esusu in West Africa, tandas in Latin
> America, chit funds in India. But these circles run on trust. Organizers can vanish with the
> money, and years of paying on time leave no record you can take anywhere.
> A normal blockchain fixes the trust, but then the whole world sees your income, your
> shortfalls and your payout.

## 3. The idea

**On screen:** the "What stays private" panel from the app, zoomed in.

> QuietCircle keeps the rules public and the numbers private. It uses Zama's fully homomorphic
> encryption, so the contract can compare, add and transfer encrypted amounts without ever
> decrypting them.

## 4. Demo: wallet and creating a circle

**On screen:** connect MetaMask → "Get 500 test dUSD" → "✓ QuietCircle can collect your
contributions" → fill "Start a circle" (100 dUSD, 10 minutes) → Create circle. Then show the
contribution as "🔒 encrypted" and click Decrypt → "100 dUSD". Optional: the transaction on
BscScan showing only a handle.

> Here is the live app. I connect my wallet and get test dUSD, a confidential ERC-7984
> stablecoin. My balance is encrypted: only I can decrypt it.
> I allow QuietCircle to collect my contributions, and start a circle at one hundred dUSD per
> round. That amount is encrypted in my browser before it is sent. On the block explorer it is
> just a handle. Only members can decrypt it.

## 5. Demo: paying in and paying out

**On screen:** second wallet clicks "Join circle" → organizer clicks "Start circle" → both click
"Contribute this round" ("2/2 paid") → "Pay out round 1" → recipient decrypts balance: "600 dUSD".

> A second member joins, and the organizer starts the circle. Each member presses Contribute,
> and the contract pulls exactly the encrypted amount.
> If someone is short, the token moves an encrypted zero instead of failing, so only the payer
> knows.
> Once everyone has paid, or the deadline passes, anyone can pay out. The encrypted pot goes to
> the next member in line, and only they can see it arrive: six hundred dUSD, including the two
> hundred pot.

## 6. Demo: the Credit Passport

**On screen:** Credit Passport tab → "Paid in full and on time: 1 of 1" → Share a Passport proof
(viewer address, "missed at most 0", which is "never missed a round") → switch wallet → "Check a proof someone shared with you" →
Decrypt → "yes". Then show a circle created with "Check applicants' Credit Passport" ticked.

> Every full, on-time payment adds one to an encrypted counter only you can read: your Credit
> Passport.
> You can prove one fact about it, like "I never missed a round", to any wallet you choose: a
> lender, a landlord, or a new circle. They decrypt a single yes or no. Never your count, never
> your amounts.
> Organizers can require it too: before approving you, they see just that one yes or no.

## 7. What stays private, what stays public

**On screen:** the "What stays private" panel again, each line highlighted as it is read.

> So contribution amounts are for members only. Your payout, your shortfalls and your record
> are yours alone. Public is only what a group needs to trust the process: who is in, the payout
> order, the deadlines, and who pressed Contribute.

## 8. Built with, and close

**On screen:** GitHub repo page, then the logos or names: Zama FHEVM · OpenZeppelin Confidential
Contracts (ERC-7984) · BNB Smart Chain. End card: "QuietCircle: save together, stay private." with
the live link and repo link.

> Built with Zama's FHEVM and OpenZeppelin confidential contracts on BNB Smart Chain testnet.
> Tested end to end with real wallets, open source, and live today, with no backend.
> QuietCircle. Save together. Stay private.
