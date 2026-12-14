import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../data/seedData';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  filterAndSortOffers,
  getMemberBalance,
  getOfferStats,
  getWalletSummary,
  rateSession,
} from './skillswapRules';

const FIXED_NOW = Date.UTC(2026, 11, 14, 10, 0, 0);
const HOUR = 60 * 60 * 1000;

test('every seeded member wallet reconciles with startingCredits + sum(ledger)', () => {
  const state = createInitialState(FIXED_NOW);
  assert.equal(state.rollNumber, '2601040043');
  assert.equal(state.offers.length, 14);
  for (const member of state.members) {
    const summary = getWalletSummary(state, member.id);
    assert.equal(summary.isReconciled, true);
    assert.equal(summary.balance, summary.startingCredits + summary.netTransactions);
  }
  assert.equal(getMemberBalance(state, 'm-ananya'), 10);
  assert.equal(getMemberBalance(state, 'm-devansh'), 4);
  assert.equal(getMemberBalance(state, 'm-nisha'), 8);
  assert.equal(getMemberBalance(state, 'm-kabir'), 10);
  assert.equal(getMemberBalance(state, 'm-rohan'), 2);
});

test('happy-path booking deducts credits immediately and does not credit mentor until completion', () => {
  const state = createInitialState(FIXED_NOW);
  const mentorBalanceBefore = getMemberBalance(state, 'm-devansh');

  // Ananya (10 cr) books Devansh's 3-credit Figma Auto-Layout Clinic (off-3, slot s2)
  const result = bookSession(
    state,
    { learnerId: 'm-ananya', offerId: 'off-3', slotId: 'off-3-s2' },
    FIXED_NOW
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(getMemberBalance(result.state, 'm-ananya'), 7);
  // Mentor must NOT receive credits at booking time
  assert.equal(getMemberBalance(result.state, 'm-devansh'), mentorBalanceBefore);
  assert.equal(result.booking.id, 'BK-1012');
  assert.equal(result.booking.status, 'Booked');
  assert.equal(getWalletSummary(result.state, 'm-ananya').isReconciled, true);
});

test('blocks booking when learner lacks sufficient credits', () => {
  const state = createInitialState(FIXED_NOW);
  // Devansh has 4 credits and tries to book a 5-credit session (off-4, wait he owns off-4! Use Ananya/Kabir's 5-credit or 4-credit? Let's create a 5-credit offer by Kabir with open slot)
  const created = createOffer(
    state,
    {
      mentorId: 'm-kabir',
      title: 'Kernel Profiling Lab',
      description: 'Use perf and eBPF to trace syscalls and CPU bottlenecks.',
      category: 'Programming',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      slotStartTimes: [FIXED_NOW + 30 * HOUR],
    },
    FIXED_NOW
  );
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const result = bookSession(
    created.state,
    {
      learnerId: 'm-devansh',
      offerId: created.offer.id,
      slotId: created.offer.slots[0].id,
    },
    FIXED_NOW
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.error, /insufficient credits/i);
  }
});

test('blocks self-booking, taken slots, past slots, 4th active booking, and overlapping times', () => {
  const state = createInitialState(FIXED_NOW);

  // 1. Self-booking
  const selfRes = bookSession(
    state,
    { learnerId: 'm-ananya', offerId: 'off-1', slotId: 'off-1-s2' },
    FIXED_NOW
  );
  assert.equal(selfRes.ok, false);
  if (!selfRes.ok) assert.match(selfRes.error, /own skill offer/i);

  // 2. Slot already taken (off-1-s1 is booked by Devansh; test with Rohan)
  const takenRes = bookSession(
    state,
    { learnerId: 'm-rohan', offerId: 'off-1', slotId: 'off-1-s1' },
    FIXED_NOW
  );
  assert.equal(takenRes.ok, false);
  if (!takenRes.ok) assert.match(takenRes.error, /already been booked/i);

  // 3. Slot in the past (advance now past off-1-s2 startTime)
  const slot2 = state.offers[0].slots[1];
  const pastRes = bookSession(
    state,
    { learnerId: 'm-rohan', offerId: 'off-1', slotId: slot2.id },
    slot2.startTime + 1000
  );
  assert.equal(pastRes.ok, false);
  if (!pastRes.ok) assert.match(pastRes.error, /past/i);

  // 4. Nisha already holds 3 active bookings -> 4th blocked
  const limitRes = bookSession(
    state,
    { learnerId: 'm-nisha', offerId: 'off-1', slotId: 'off-1-s2' },
    FIXED_NOW
  );
  assert.equal(limitRes.ok, false);
  if (!limitRes.ok) assert.match(limitRes.error, /limit reached/i);

  // 5. Overlapping time booking
  const sameTimeOffer = createOffer(
    state,
    {
      mentorId: 'm-kabir',
      title: 'Overlap Test Skill',
      description: 'A workshop scheduled at the exact same time as another open slot.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 2,
      slotStartTimes: [state.offers[0].slots[1].startTime],
    },
    FIXED_NOW
  );
  assert.equal(sameTimeOffer.ok, true);
  if (!sameTimeOffer.ok) return;

  const first = bookSession(
    sameTimeOffer.state,
    { learnerId: 'm-ananya', offerId: 'off-3', slotId: 'off-3-s2' },
    FIXED_NOW
  );
  assert.equal(first.ok, true);
  if (!first.ok) return;

  // Create another offer overlapping off-3-s2 for Ananya
  const overlapOffer = createOffer(
    first.state,
    {
      mentorId: 'm-rohan',
      title: 'Calculus Office Hours',
      description: 'Solve multivariable calculus problem sets together step by step.',
      category: 'Academics',
      level: 'Intermediate',
      durationMinutes: 30,
      creditCost: 1,
      slotStartTimes: [first.booking.startTime + 15 * 60 * 1000],
    },
    FIXED_NOW
  );
  assert.equal(overlapOffer.ok, true);
  if (!overlapOffer.ok) return;

  const overlapAttempt = bookSession(
    overlapOffer.state,
    {
      learnerId: 'm-ananya',
      offerId: overlapOffer.offer.id,
      slotId: overlapOffer.offer.slots[0].id,
    },
    FIXED_NOW
  );
  assert.equal(overlapAttempt.ok, false);
  if (!overlapAttempt.ok) {
    assert.match(overlapAttempt.error, /overlap/i);
  }
});

test('cancellation follows the 2-hour refund rule, rounds down, frees the slot, and blocks cancelling Completed sessions', () => {
  const state = createInitialState(FIXED_NOW);

  // Cancel BK-1001 (5 hours before start, cost 3) -> full refund of 3
  const fullCancel = cancelSession(
    state,
    { memberId: 'm-devansh', sessionId: 'BK-1001' },
    FIXED_NOW
  );
  assert.equal(fullCancel.ok, true);
  if (!fullCancel.ok) return;
  assert.equal(fullCancel.refundAmount, 3);
  assert.equal(fullCancel.isFullRefund, true);
  assert.equal(getMemberBalance(fullCancel.state, 'm-devansh'), 7);

  // Slot off-1-s1 must now be free and bookable by someone else
  const freedOffer = fullCancel.state.offers.find((o) => o.id === 'off-1')!;
  const freedSlot = freedOffer.slots.find((s) => s.id === 'off-1-s1')!;
  assert.equal(freedSlot.isBooked, false);
  assert.equal(freedSlot.bookingId, null);

  // Cancel BK-1002 (1 hour before start, cost 3) -> 50% rounded down = 1 credit
  const halfCancel = cancelSession(
    fullCancel.state,
    { memberId: 'm-devansh', sessionId: 'BK-1002' },
    FIXED_NOW
  );
  assert.equal(halfCancel.ok, true);
  if (!halfCancel.ok) return;
  assert.equal(halfCancel.refundAmount, 1);
  assert.equal(halfCancel.isFullRefund, false);
  assert.equal(getMemberBalance(halfCancel.state, 'm-devansh'), 8);
  assert.equal(getWalletSummary(halfCancel.state, 'm-devansh').isReconciled, true);

  // Cannot cancel Completed session BK-1010
  const cancelCompleted = cancelSession(
    halfCancel.state,
    { memberId: 'm-devansh', sessionId: 'BK-1010' },
    FIXED_NOW
  );
  assert.equal(cancelCompleted.ok, false);
  if (!cancelCompleted.ok) {
    assert.match(cancelCompleted.error, /completed/i);
  }
});

test('mentor completion enforces start time, blocks cancelled sessions, credits mentor, and rating is once-only', () => {
  const state = createInitialState(FIXED_NOW);

  // Cannot complete BK-1007 before its start time (+28h)
  const tooEarly = completeSession(
    state,
    { mentorId: 'm-kabir', sessionId: 'BK-1007' },
    FIXED_NOW
  );
  assert.equal(tooEarly.ok, false);
  if (!tooEarly.ok) assert.match(tooEarly.error, /after its start time/i);

  // Complete BK-1006 (-90m past start time, cost 3) -> Kabir balance 10 -> 13
  const completed = completeSession(
    state,
    { mentorId: 'm-kabir', sessionId: 'BK-1006' },
    FIXED_NOW
  );
  assert.equal(completed.ok, true);
  if (!completed.ok) return;
  assert.equal(completed.earnedCredits, 3);
  assert.equal(getMemberBalance(completed.state, 'm-kabir'), 13);
  assert.equal(getWalletSummary(completed.state, 'm-kabir').isReconciled, true);

  // Learner Rohan rates BK-1006 once -> offer off-9 average rating becomes 4.0
  const ratedOnce = rateSession(
    completed.state,
    {
      learnerId: 'm-rohan',
      sessionId: 'BK-1006',
      rating: 4,
      comment: 'Very practical walkthrough.',
    },
    FIXED_NOW
  );
  assert.equal(ratedOnce.ok, true);
  if (!ratedOnce.ok) return;

  const off9 = ratedOnce.state.offers.find((o) => o.id === 'off-9')!;
  const stats = getOfferStats(off9, ratedOnce.state.sessions, FIXED_NOW);
  assert.equal(stats.averageRating, 4);
  assert.equal(stats.ratingCount, 1);

  // Second rating must be blocked
  const ratedTwice = rateSession(
    ratedOnce.state,
    { learnerId: 'm-rohan', sessionId: 'BK-1006', rating: 5 },
    FIXED_NOW
  );
  assert.equal(ratedTwice.ok, false);
  if (!ratedTwice.ok) assert.match(ratedTwice.error, /only be rated once/i);

  // Mentor cannot complete a cancelled session
  const cancelledFirst = cancelSession(
    ratedOnce.state,
    { memberId: 'm-rohan', sessionId: 'BK-1007' },
    FIXED_NOW
  );
  assert.equal(cancelledFirst.ok, true);
  if (!cancelledFirst.ok) return;

  const completeCancelled = completeSession(
    cancelledFirst.state,
    { mentorId: 'm-kabir', sessionId: 'BK-1007' },
    FIXED_NOW + 40 * HOUR
  );
  assert.equal(completeCancelled.ok, false);
  if (!completeCancelled.ok) assert.match(completeCancelled.error, /cancelled/i);
});

test('createOffer rejects empty slots and invalid entries; marketplace filter/sort/fully-booked work', () => {
  const state = createInitialState(FIXED_NOW);

  const noSlots = createOffer(
    state,
    {
      mentorId: 'm-ananya',
      title: 'Docker Fundamentals',
      description: 'Containerize Node and Python microservices cleanly.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 2,
      slotStartTimes: [],
    },
    FIXED_NOW
  );
  assert.equal(noSlots.ok, false);
  if (!noSlots.ok) assert.match(noSlots.error, /at least one/i);

  const off14 = state.offers.find((o) => o.id === 'off-14')!;
  assert.equal(getOfferStats(off14, state.sessions, FIXED_NOW).isFullyBooked, true);

  const programmingCostAsc = filterAndSortOffers(
    state.offers,
    state.sessions,
    { search: '', category: 'Programming', level: 'All', sort: 'cost_asc' },
    FIXED_NOW
  );
  assert.ok(programmingCostAsc.length >= 3);
  assert.ok(programmingCostAsc[0].creditCost <= programmingCostAsc[1].creditCost);
});
