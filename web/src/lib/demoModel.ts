/**
 * The story behind the no-wallet demo: a three-member circle played in the browser, with no chain and
 * no encryption. test/DemoModel.ts plays the same story on the real contracts and checks that every
 * number here matches, so the demo cannot drift from what QuietCircle does.
 */
export const DEMO_MEMBERS = ['Chidi', 'Bola', 'Amina'] as const; // payout order: the organizer is last
export type DemoMember = (typeof DEMO_MEMBERS)[number];
export const DEMO_ORGANIZER: DemoMember = 'Amina';
export const DEMO_CONTRIBUTION = 100;
export const DEMO_START: Record<DemoMember, number> = { Chidi: 500, Bola: 160, Amina: 500 };
/** The Passport question in the last step: "missed at most 0 rounds". */
export const DEMO_MAX_MISSES = 0;

export type DemoAction = 'start' | 'pay' | 'payout' | 'passport';
export const DEMO_STEPS: DemoAction[] = ['start', 'pay', 'payout', 'pay', 'payout', 'pay', 'payout', 'passport'];

export type DemoState = {
  round: number; // 0-based; equals the member count once finished
  paidThisRound: boolean; // everyone pressed Contribute (public)
  pot: number; // encrypted: nobody can read it
  balance: Record<DemoMember, number>; // encrypted: that member only
  lastInFull: Record<DemoMember, boolean | null>; // encrypted: that member only
  onTime: Record<DemoMember, number>; // encrypted: that member only
  passport: Record<DemoMember, boolean> | null; // encrypted: that member and the viewer they chose
};

const each = <T>(f: (m: DemoMember) => T) =>
  Object.fromEntries(DEMO_MEMBERS.map((m) => [m, f(m)])) as Record<DemoMember, T>;

/** The state after the first `count` steps. */
export function demoState(count: number): DemoState {
  const s: DemoState = {
    round: 0,
    paidThisRound: false,
    pot: 0,
    balance: { ...DEMO_START },
    lastInFull: each(() => null),
    onTime: each(() => 0),
    passport: null,
  };
  const moved = each(() => 0);
  const inFullSoFar = each(() => true);

  for (const action of DEMO_STEPS.slice(0, count)) {
    if (action === 'pay') {
      for (const m of DEMO_MEMBERS) {
        // A short balance moves zero instead of failing, so nobody else can tell.
        const inFull = s.balance[m] >= DEMO_CONTRIBUTION;
        moved[m] = inFull ? DEMO_CONTRIBUTION : 0;
        s.balance[m] -= moved[m];
        s.pot += moved[m];
        s.lastInFull[m] = inFull;
        inFullSoFar[m] = inFullSoFar[m] && inFull;
        if (inFull) s.onTime[m] += 1;
      }
      s.paidThisRound = true;
    } else if (action === 'payout') {
      const recipient = DEMO_MEMBERS[s.round];
      if (inFullSoFar[recipient]) s.balance[recipient] += s.pot;
      else for (const m of DEMO_MEMBERS) s.balance[m] += moved[m];
      s.pot = 0;
      s.paidThisRound = false;
      s.round += 1;
    } else if (action === 'passport') {
      const needed = Math.max(1, s.round - DEMO_MAX_MISSES);
      s.passport = each((m) => s.onTime[m] >= needed);
    }
  }
  return s;
}
