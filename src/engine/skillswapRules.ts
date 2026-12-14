import type {
  BookingSession,
  LedgerEntry,
  MarketplaceFilters,
  OfferStats,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
  WalletSummary,
} from '../types/skillswap';

export const MAX_ACTIVE_BOOKINGS = 3;
export const CANCELLATION_FULL_REFUND_MS = 2 * 60 * 60 * 1000;
export const STARTING_CREDITS = 10;

export const SKILL_CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Writing & Career',
];

export const SKILL_LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export type RuleResult<T extends object = Record<never, never>> =
  | ({ ok: true; state: SkillSwapState } & T)
  | { ok: false; error: string };

export function getMemberBalance(state: SkillSwapState, memberId: string): number {
  const member = state.members.find((m) => m.id === memberId);
  if (!member) return 0;
  const ledgerSum = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return member.startingCredits + ledgerSum;
}

export function getWalletSummary(state: SkillSwapState, memberId: string): WalletSummary {
  const member = state.members.find((m) => m.id === memberId);
  const startingCredits = member ? member.startingCredits : STARTING_CREDITS;
  const entries = state.ledger.filter((e) => e.memberId === memberId);

  let netTransactions = 0;
  let totalSpent = 0;
  let totalRefunded = 0;
  let totalEarned = 0;

  for (const entry of entries) {
    netTransactions += entry.amount;
    if (entry.type === 'booking') totalSpent += Math.abs(entry.amount);
    if (entry.type === 'refund') totalRefunded += entry.amount;
    if (entry.type === 'earning') totalEarned += entry.amount;
  }

  const balance = startingCredits + netTransactions;

  return {
    startingCredits,
    netTransactions,
    balance,
    totalSpent,
    totalRefunded,
    totalEarned,
    entryCount: entries.length,
    isReconciled: balance === startingCredits + netTransactions,
  };
}

export function getActiveBookingsForMember(
  state: SkillSwapState,
  memberId: string
): BookingSession[] {
  return state.sessions.filter(
    (s) => s.learnerId === memberId && s.status === 'Booked'
  );
}

export function getOfferStats(
  offer: SkillOffer,
  sessions: BookingSession[],
  now: number = Date.now()
): OfferStats {
  const openSlotsCount = offer.slots.filter(
    (slot) => !slot.isBooked && slot.startTime > now
  ).length;

  const ratedSessions = sessions.filter(
    (s) => s.offerId === offer.id && s.status === 'Completed' && s.rating !== null
  );

  const ratingCount = ratedSessions.length;
  const averageRating =
    ratingCount > 0
      ? Math.round(
          (ratedSessions.reduce((sum, s) => sum + (s.rating ?? 0), 0) / ratingCount) * 10
        ) / 10
      : null;

  return {
    openSlotsCount,
    totalSlotsCount: offer.slots.length,
    averageRating,
    ratingCount,
    isFullyBooked: openSlotsCount === 0,
  };
}

export function filterAndSortOffers(
  offers: SkillOffer[],
  sessions: BookingSession[],
  filters: MarketplaceFilters,
  now: number = Date.now()
): SkillOffer[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = offers.filter((offer) => {
    const matchesSearch =
      query.length === 0 ||
      offer.title.toLowerCase().includes(query) ||
      offer.mentorName.toLowerCase().includes(query);

    const matchesCategory =
      filters.category === 'All' || offer.category === filters.category;

    const matchesLevel =
      filters.level === 'All' || offer.level === filters.level;

    return matchesSearch && matchesCategory && matchesLevel;
  });

  const statsMap = new Map<string, OfferStats>();
  for (const offer of filtered) {
    statsMap.set(offer.id, getOfferStats(offer, sessions, now));
  }

  return [...filtered].sort((a, b) => {
    const statsA = statsMap.get(a.id)!;
    const statsB = statsMap.get(b.id)!;

    switch (filters.sort) {
      case 'cost_asc':
        return a.creditCost - b.creditCost || b.createdAt - a.createdAt;
      case 'cost_desc':
        return b.creditCost - a.creditCost || b.createdAt - a.createdAt;
      case 'rating_desc': {
        const rateA = statsA.averageRating ?? -1;
        const rateB = statsB.averageRating ?? -1;
        return rateB - rateA || statsB.ratingCount - statsA.ratingCount;
      }
      case 'slots_desc':
        return statsB.openSlotsCount - statsA.openSlotsCount;
      case 'featured':
      default:
        // Open offers first, then newest
        if (statsA.isFullyBooked !== statsB.isFullyBooked) {
          return statsA.isFullyBooked ? 1 : -1;
        }
        return b.createdAt - a.createdAt;
    }
  });
}

export function slotsOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA;
}

export function bookSession(
  state: SkillSwapState,
  params: { learnerId: string; offerId: string; slotId: string },
  now: number = Date.now()
): RuleResult<{ booking: BookingSession }> {
  const learner = state.members.find((m) => m.id === params.learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected member account was not found.' };
  }

  const offer = state.offers.find((o) => o.id === params.offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer was not found.' };
  }

  // Block 5: Learner cannot book their own offer
  if (offer.mentorId === learner.id) {
    return {
      ok: false,
      error: 'Self-booking blocked: You cannot book your own skill offer.',
    };
  }

  const slot = offer.slots.find((s) => s.id === params.slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found.' };
  }

  // Block 2: Slot is already taken or in the past
  if (slot.isBooked) {
    return {
      ok: false,
      error: 'Slot unavailable: This time slot has already been booked by another learner.',
    };
  }

  if (slot.startTime <= now) {
    return {
      ok: false,
      error: 'Slot unavailable: Cannot book a time slot in the past.',
    };
  }

  // Block 3: Maximum 3 active bookings per learner
  const activeBookings = getActiveBookingsForMember(state, learner.id);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached: You already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel one before booking another.`,
    };
  }

  // Block 4: Overlapping time with another active session
  const conflictingSession = activeBookings.find((existing) =>
    slotsOverlap(existing.startTime, existing.endTime, slot.startTime, slot.endTime)
  );
  if (conflictingSession) {
    return {
      ok: false,
      error: `Time overlap blocked: This slot overlaps with your active session "${conflictingSession.offerTitle}" (${conflictingSession.id}).`,
    };
  }

  // Block 1: Insufficient credits
  const currentBalance = getMemberBalance(state, learner.id);
  if (currentBalance < offer.creditCost) {
    return {
      ok: false,
      error: `Insufficient credits: This session requires ${offer.creditCost} credits, but your balance is ${currentBalance} credits.`,
    };
  }

  const bookingId = `BK-${state.nextBookingSeq}`;

  const newBooking: BookingSession = {
    id: bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    category: offer.category,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    learnerId: learner.id,
    learnerName: learner.name,
    slotId: slot.id,
    startTime: slot.startTime,
    endTime: slot.endTime,
    durationMinutes: offer.durationMinutes,
    creditsPaid: offer.creditCost,
    refundAmount: null,
    status: 'Booked',
    rating: null,
    reviewComment: null,
    createdAt: now,
    updatedAt: now,
  };

  const ledgerEntry: LedgerEntry = {
    id: `led-${bookingId}-book-${now}`,
    memberId: learner.id,
    type: 'booking',
    amount: -offer.creditCost,
    timestamp: now,
    sessionId: bookingId,
    offerTitle: offer.title,
    note: `Booked session with ${offer.mentorName}`,
  };

  const nextOffers = state.offers.map((o) => {
    if (o.id !== offer.id) return o;
    return {
      ...o,
      slots: o.slots.map((s) =>
        s.id === slot.id ? { ...s, isBooked: true, bookingId } : s
      ),
    };
  });

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    sessions: [newBooking, ...state.sessions],
    ledger: [ledgerEntry, ...state.ledger],
    nextBookingSeq: state.nextBookingSeq + 1,
  };

  return { ok: true, state: nextState, booking: newBooking };
}

export function previewCancellationRefund(
  session: BookingSession,
  now: number = Date.now()
): { refundAmount: number; isFullRefund: boolean; msUntilStart: number } {
  const msUntilStart = session.startTime - now;
  const isFullRefund = msUntilStart >= CANCELLATION_FULL_REFUND_MS;
  const refundAmount = isFullRefund
    ? session.creditsPaid
    : Math.floor(session.creditsPaid * 0.5);
  return { refundAmount, isFullRefund, msUntilStart };
}

export function cancelSession(
  state: SkillSwapState,
  params: { memberId: string; sessionId: string },
  now: number = Date.now()
): RuleResult<{ refundAmount: number; isFullRefund: boolean }> {
  const session = state.sessions.find((s) => s.id === params.sessionId);
  if (!session) {
    return { ok: false, error: 'Booking session was not found.' };
  }

  if (session.learnerId !== params.memberId) {
    return {
      ok: false,
      error: 'Only the learner who booked this session can cancel it.',
    };
  }

  if (session.status === 'Completed') {
    return {
      ok: false,
      error: 'Cannot cancel: Completed sessions cannot be cancelled.',
    };
  }

  if (session.status === 'Cancelled') {
    return {
      ok: false,
      error: 'This session has already been cancelled.',
    };
  }

  const { refundAmount, isFullRefund } = previewCancellationRefund(session, now);

  const nextSessions = state.sessions.map((s) =>
    s.id === session.id
      ? {
          ...s,
          status: 'Cancelled' as const,
          refundAmount,
          updatedAt: now,
        }
      : s
  );

  // Free the time slot so another learner can book it
  const nextOffers = state.offers.map((offer) => {
    if (offer.id !== session.offerId) return offer;
    return {
      ...offer,
      slots: offer.slots.map((slot) =>
        slot.id === session.slotId
          ? { ...slot, isBooked: false, bookingId: null }
          : slot
      ),
    };
  });

  const refundEntry: LedgerEntry = {
    id: `led-${session.id}-refund-${now}`,
    memberId: session.learnerId,
    type: 'refund',
    amount: refundAmount,
    timestamp: now,
    sessionId: session.id,
    offerTitle: session.offerTitle,
    note: isFullRefund
      ? 'Full refund (cancelled at least 2 hours before start)'
      : '50% refund rounded down (cancelled within 2 hours of start)',
  };

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    sessions: nextSessions,
    ledger: [refundEntry, ...state.ledger],
  };

  return { ok: true, state: nextState, refundAmount, isFullRefund };
}

export function completeSession(
  state: SkillSwapState,
  params: { mentorId: string; sessionId: string },
  now: number = Date.now()
): RuleResult<{ earnedCredits: number }> {
  const session = state.sessions.find((s) => s.id === params.sessionId);
  if (!session) {
    return { ok: false, error: 'Booking session was not found.' };
  }

  if (session.mentorId !== params.mentorId) {
    return {
      ok: false,
      error: 'Only the mentor offering this skill can mark the session completed.',
    };
  }

  if (session.status === 'Cancelled') {
    return {
      ok: false,
      error: 'Cannot complete: Cancelled sessions cannot be marked as completed.',
    };
  }

  if (session.status === 'Completed') {
    return {
      ok: false,
      error: 'This session has already been marked as completed.',
    };
  }

  if (now < session.startTime) {
    return {
      ok: false,
      error:
        'Too early to complete: A mentor can only mark a session completed after its start time.',
    };
  }

  const nextSessions = state.sessions.map((s) =>
    s.id === session.id
      ? { ...s, status: 'Completed' as const, updatedAt: now }
      : s
  );

  const earningEntry: LedgerEntry = {
    id: `led-${session.id}-earn-${now}`,
    memberId: session.mentorId,
    type: 'earning',
    amount: session.creditsPaid,
    timestamp: now,
    sessionId: session.id,
    offerTitle: session.offerTitle,
    note: `Earned from teaching ${session.learnerName}`,
  };

  const nextState: SkillSwapState = {
    ...state,
    sessions: nextSessions,
    ledger: [earningEntry, ...state.ledger],
  };

  return { ok: true, state: nextState, earnedCredits: session.creditsPaid };
}

export function rateSession(
  state: SkillSwapState,
  params: { learnerId: string; sessionId: string; rating: number; comment?: string },
  now: number = Date.now()
): RuleResult {
  const session = state.sessions.find((s) => s.id === params.sessionId);
  if (!session) {
    return { ok: false, error: 'Booking session was not found.' };
  }

  if (session.learnerId !== params.learnerId) {
    return {
      ok: false,
      error: 'Only the learner who attended this session can rate it.',
    };
  }

  if (session.status !== 'Completed') {
    return {
      ok: false,
      error: 'Rating blocked: You can only rate a session after it is completed.',
    };
  }

  if (session.rating !== null) {
    return {
      ok: false,
      error: 'Already rated: Each completed session can only be rated once.',
    };
  }

  if (!Number.isInteger(params.rating) || params.rating < 1 || params.rating > 5) {
    return {
      ok: false,
      error: 'Invalid rating: Please choose a whole-number rating from 1 to 5.',
    };
  }

  const nextSessions = state.sessions.map((s) =>
    s.id === session.id
      ? {
          ...s,
          rating: params.rating,
          reviewComment: params.comment?.trim() ? params.comment.trim() : null,
          updatedAt: now,
        }
      : s
  );

  return {
    ok: true,
    state: {
      ...state,
      sessions: nextSessions,
    },
  };
}

export function createOffer(
  state: SkillSwapState,
  params: {
    mentorId: string;
    title: string;
    description: string;
    category: SkillCategory;
    level: SkillLevel;
    durationMinutes: 30 | 60;
    creditCost: number;
    slotStartTimes: number[];
  },
  now: number = Date.now()
): RuleResult<{ offer: SkillOffer }> {
  const mentor = state.members.find((m) => m.id === params.mentorId);
  if (!mentor) {
    return { ok: false, error: 'Mentor account was not found.' };
  }

  const cleanTitle = params.title.trim();
  if (cleanTitle.length < 3) {
    return {
      ok: false,
      error: 'Invalid title: Please enter a skill title of at least 3 characters.',
    };
  }

  const cleanDescription = params.description.trim();
  if (cleanDescription.length < 10) {
    return {
      ok: false,
      error: 'Invalid description: Please enter at least 10 characters explaining what learners will cover.',
    };
  }

  if (!SKILL_CATEGORIES.includes(params.category)) {
    return { ok: false, error: 'Invalid category selected.' };
  }

  if (!SKILL_LEVELS.includes(params.level)) {
    return { ok: false, error: 'Invalid skill level selected.' };
  }

  if (params.durationMinutes !== 30 && params.durationMinutes !== 60) {
    return { ok: false, error: 'Duration must be either 30 or 60 minutes.' };
  }

  if (
    !Number.isInteger(params.creditCost) ||
    params.creditCost < 1 ||
    params.creditCost > 5
  ) {
    return {
      ok: false,
      error: 'Invalid credit cost: Cost must be a whole number between 1 and 5 credits.',
    };
  }

  if (!params.slotStartTimes || params.slotStartTimes.length === 0) {
    return {
      ok: false,
      error: 'Missing time slots: Please add at least one future time slot.',
    };
  }

  const sortedStarts = [...params.slotStartTimes].sort((a, b) => a - b);
  const durationMs = params.durationMinutes * 60 * 1000;

  for (let i = 0; i < sortedStarts.length; i++) {
    const start = sortedStarts[i];
    if (!Number.isFinite(start) || start <= now) {
      return {
        ok: false,
        error: 'Invalid time slot: All offered time slots must be in the future.',
      };
    }
    if (i > 0 && sortedStarts[i - 1] + durationMs > start) {
      return {
        ok: false,
        error: 'Overlapping slots: Two time slots in your offer overlap each other.',
      };
    }
  }

  const offerId = `off-${now}-${Math.random().toString(36).slice(2, 6)}`;
  const slots: TimeSlot[] = sortedStarts.map((startTime, idx) => ({
    id: `${offerId}-slot-${idx + 1}`,
    offerId,
    startTime,
    endTime: startTime + durationMs,
    isBooked: false,
    bookingId: null,
  }));

  const newOffer: SkillOffer = {
    id: offerId,
    mentorId: mentor.id,
    mentorName: mentor.name,
    title: cleanTitle,
    description: cleanDescription,
    category: params.category,
    level: params.level,
    durationMinutes: params.durationMinutes,
    creditCost: params.creditCost,
    slots,
    createdAt: now,
  };

  return {
    ok: true,
    state: {
      ...state,
      offers: [newOffer, ...state.offers],
    },
    offer: newOffer,
  };
}

export function getRecommendedOffers(
  state: SkillSwapState,
  memberId: string,
  now: number = Date.now()
): SkillOffer[] {
  const memberBookings = state.sessions.filter((s) => s.learnerId === memberId);
  if (memberBookings.length === 0) return [];

  const preferredCategories = new Set(memberBookings.map((b) => b.category));
  const alreadyBookedOfferIds = new Set(
    memberBookings.filter((b) => b.status === 'Booked').map((b) => b.offerId)
  );

  return state.offers
    .filter((offer) => {
      if (offer.mentorId === memberId) return false;
      if (alreadyBookedOfferIds.has(offer.id)) return false;
      if (!preferredCategories.has(offer.category)) return false;
      return getOfferStats(offer, state.sessions, now).openSlotsCount > 0;
    })
    .slice(0, 3);
}

export interface MentorLeaderboardEntry {
  mentorId: string;
  mentorName: string;
  department: string;
  completedSessions: number;
  creditsEarned: number;
  averageRating: number | null;
  ratingCount: number;
}

export function getTopMentorsLeaderboard(
  state: SkillSwapState
): MentorLeaderboardEntry[] {
  return state.members
    .map((member) => {
      const completed = state.sessions.filter(
        (s) => s.mentorId === member.id && s.status === 'Completed'
      );
      const rated = completed.filter((s) => s.rating !== null);
      const avg =
        rated.length > 0
          ? Math.round(
              (rated.reduce((sum, s) => sum + (s.rating ?? 0), 0) / rated.length) * 10
            ) / 10
          : null;
      const earned = completed.reduce((sum, s) => sum + s.creditsPaid, 0);

      return {
        mentorId: member.id,
        mentorName: member.name,
        department: member.department,
        completedSessions: completed.length,
        creditsEarned: earned,
        averageRating: avg,
        ratingCount: rated.length,
      };
    })
    .sort(
      (a, b) =>
        b.completedSessions - a.completedSessions ||
        b.creditsEarned - a.creditsEarned ||
        (b.averageRating ?? 0) - (a.averageRating ?? 0)
    );
}

export function exportLedgerToCsv(state: SkillSwapState, memberId: string): string {
  const member = state.members.find((m) => m.id === memberId);
  const entries = [...state.ledger]
    .filter((e) => e.memberId === memberId)
    .sort((a, b) => b.timestamp - a.timestamp);

  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const headers = ['Date', 'Member', 'Type', 'Amount', 'Session ID', 'Skill Offer', 'Note'];
  const rows = entries.map((e) => [
    escapeCsv(new Date(e.timestamp).toISOString()),
    escapeCsv(member?.name ?? memberId),
    escapeCsv(e.type),
    String(e.amount),
    escapeCsv(e.sessionId),
    escapeCsv(e.offerTitle),
    escapeCsv(e.note),
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
