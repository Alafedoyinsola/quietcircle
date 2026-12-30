# QuietCircle demo video script

Target length: about 2 minutes 30 seconds (the limit is 3 minutes). One narrator: male, warm, clear.
The narration is the quoted text (`>`), and `make_audio.py` turns it into one audio file per scene.

Live app: https://alafedoyinsola.github.io/quietcircle/ ·
Code: https://github.com/Alafedoyinsola/quietcircle

## Before recording

Everything can be recorded with one organizer wallet and practice members, plus a second wallet that
only plays the lender. Use wallets with no real funds, and hide any other accounts in MetaMask.

1. **Circle A, the clean record.** Get 500 test dUSD, allow QuietCircle, create "Market traders ajo"
   (100 dUSD, 10 minutes, deposit 1 round), add practice members, and pay all three rounds. Take back the
   deposit. The Passport now says 3 of 3.
2. **Share the proof** with the lender wallet, "missed at most 0", and record the lender decrypting "yes".
   Do this before Circle B, which adds a missed round.
3. **Circle B, the missed payment.** Same settings, named "Family esusu". Decrypt your deposit: "100 dUSD
   left". Pay round 1. In round 2 let only the practice members pay, wait for the deadline (cut the wait),
   and pay out. Decrypt your deposit again: "0 dUSD left".

---

## 1. Hook: a credit record nobody can read

**On screen:** the lender wallet, Credit Passport tab, "Check a proof someone shared with you" → Decrypt →
"yes". Title over it: "QuietCircle: private savings circles on BNB Chain".

> This lender just learned one thing about me: I have never missed a payment. Not how much I save,
> not who with, not what I earn. Just, yes.
> This is QuietCircle: private savings circles on BNB Chain, and the credit record you build in them.

## 2. The problem

**On screen:** simple slide: "Ajo · Esusu · Tanda · Chit fund · Hui", then "Runs on trust" and "Your record
stays in the group chat".

> Hundreds of millions of people save in circles: ajo and esusu in West Africa, tandas in Latin
> America, chit funds in India. Everyone pays in, and one person takes the pot.
> But someone can take an early pot and vanish, and years of paying on time leave no record. Put it on
> a normal blockchain, and the whole world sees your money.

## 3. Try it: no wallet needed

**On screen:** the front page demo. Click to "Round 2: everyone pays in", then switch "Who is looking?":
Everyone (all locked) → Amina (Bola's payment still locked) → Bola ("short").

> You can try it right now, without a wallet. Here, someone in round two did not have enough money.
> Everyone sees that they pressed Contribute. Only Bola can see that Bola was short.
> Zama's fully homomorphic encryption makes that possible: the contract checks and moves the
> amounts without ever decrypting them.

## 4. A real circle

**On screen:** the app with the wallet connected. "Start a circle": 100 dUSD, deposit "1 round" → Create →
"Add 2 practice members" → Start circle. Show "Contribution per round 🔒 encrypted" → Decrypt →
"100 dUSD".

> Now the real app, on BNB testnet. I set the contribution, and it is encrypted in my browser before
> it is sent. I ask everyone for a deposit of one round, and that amount stays encrypted too.
> A circle needs people, so for testing I add two practice members: simulated wallets that join and
> pay like anyone else.

## 5. When someone misses a payment

**On screen:** Circle B. "Your deposit" → Decrypt → "100 dUSD left". Round 2: "2/3 paid · deadline passed" →
Pay out round 2 → Decrypt the deposit again → "0 dUSD left".

> Now I miss a round. The deadline passes, and my deposit fills the gap, so the next person still
> gets a full pot.
> If I had paid short instead, nobody else would even know. But my record still counts it as missed,
> and once the deposit runs out, missing again costs me my own pot.
> Ask for a deposit on every later round, and taking the first pot and running gains nothing.

## 6. The Credit Passport

**On screen:** Circle A's record: "Paid in full and on time: 3" of 3 → "Share a Passport proof", missed at most
0 → the "Check applicants' Credit Passport" box in the create form.

> Every full, on-time payment adds one to an encrypted counter that only I can read. I choose who gets
> an answer, and they decrypt a single yes or no.
> A new circle can ask for it before letting me in. That is how a good name travels, without your
> history travelling with it.

## 7. Built with, and close

**On screen:** the GitHub repo and its green test run, then the names: Zama FHEVM · OpenZeppelin Confidential
Contracts (ERC-7984) · BNB Smart Chain. End card: "QuietCircle: save together, stay private." with the
live link and repo link.

> It is built with Zama's FHEVM and OpenZeppelin confidential contracts, with thirty-two passing
> tests and no backend. It is open source, and live on BNB testnet today.
> QuietCircle. Save together. Stay private.
