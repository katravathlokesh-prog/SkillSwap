import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  List,
  Star,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { previewCancellationRefund } from '../engine/skillswapRules';
import type {
  BookingSession,
  Member,
  SessionStatus,
  SkillSwapState,
} from '../types/skillswap';
import type { ButtonStyleConfig } from '../utils/buttonCustomization';
import {
  formatDateTime,
  formatDayHeader,
  formatRelativeTiming,
  formatTimeOnly,
} from '../utils/formatters';
import { InteractiveButton } from './InteractiveButton';

interface MySessionsViewProps {
  state: SkillSwapState;
  member: Member;
  buttonStyle: ButtonStyleConfig;
  onCancelSession: (
    sessionId: string
  ) => { ok: true; refundAmount: number; isFullRefund: boolean } | { ok: false; error: string };
  onRateSession: (
    sessionId: string,
    rating: number,
    comment: string
  ) => { ok: true } | { ok: false; error: string };
  onBrowseMarketplace: () => void;
}

export function MySessionsView({
  state,
  member,
  buttonStyle,
  onCancelSession,
  onRateSession,
  onBrowseMarketplace,
}: MySessionsViewProps) {
  const showSheen = buttonStyle.finish === 'sheen';
  const [statusFilter, setStatusFilter] = useState<SessionStatus | 'All'>('All');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [confirmingCancelId, setConfirmingCancelId] = useState<string | null>(null);
  const [ratingDrafts, setRatingDrafts] = useState<
    Record<string, { rating: number; comment: string }>
  >({});
  const [hoveredStars, setHoveredStars] = useState<Record<string, number>>({});
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const now = Date.now();
  const memberSessions = state.sessions
    .filter((s) => s.learnerId === member.id)
    .sort((a, b) => {
      if (a.status === 'Booked' && b.status !== 'Booked') return -1;
      if (a.status !== 'Booked' && b.status === 'Booked') return 1;
      return a.status === 'Booked'
        ? a.startTime - b.startTime
        : b.startTime - a.startTime;
    });

  const visibleSessions =
    statusFilter === 'All'
      ? memberSessions
      : memberSessions.filter((s) => s.status === statusFilter);

  const handleConfirmCancel = (session: BookingSession) => {
    const res = onCancelSession(session.id);
    setConfirmingCancelId(null);
    if (!res.ok) {
      setBanner({ type: 'error', text: res.error });
      return;
    }
    setBanner({
      type: 'success',
      text: res.isFullRefund
        ? `Session ${session.id} cancelled (>= 2h rule): Full refund of ${res.refundAmount} credits issued and time slot reopened.`
        : `Session ${session.id} cancelled (< 2h rule): 50% rounded-down refund of ${res.refundAmount} ${res.refundAmount === 1 ? 'credit' : 'credits'} issued and time slot reopened.`,
    });
  };

  const handleRatingSubmit = (sessionId: string) => {
    const draft = ratingDrafts[sessionId];
    const score = draft?.rating ?? 0;
    const comment = draft?.comment ?? '';
    const res = onRateSession(sessionId, score, comment);
    if (!res.ok) {
      setBanner({ type: 'error', text: res.error });
      return;
    }
    setBanner({
      type: 'success',
      text: `Thank you! Your ${score}/5 rating for ${sessionId} has been recorded and the offer rating updated.`,
    });
  };

  // Build 7-day calendar buckets for upcoming Booked sessions
  const upcomingBooked = memberSessions
    .filter((s) => s.status === 'Booked' && s.endTime >= now - 2 * 60 * 60 * 1000)
    .sort((a, b) => a.startTime - b.startTime);

  const scheduleGroups = upcomingBooked.reduce<Record<string, BookingSession[]>>(
    (acc, session) => {
      const key = new Date(session.startTime).toDateString();
      if (!acc[key]) acc[key] = [];
      acc[key].push(session);
      return acc;
    },
    {}
  );

  const renderStatusLabel = (status: SessionStatus) => {
    if (status === 'Booked') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B3B6F] dark:text-[#93B4E8]">
          <Clock className="h-3.5 w-3.5" />
          <span>Booked</span>
        </span>
      );
    }
    if (status === 'Completed') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Completed</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#54627A] dark:text-[#9AA9C2]">
        <XCircle className="h-3.5 w-3.5" />
        <span>Cancelled</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#060911] dark:text-[#F4F7FC]">
            My Learning Sessions
          </h1>
          <p className="mt-1 text-sm text-[#475875] dark:text-[#9AAACA]">
            Track bookings, cancel with the 2-hour refund rule, and rate completed sessions for{' '}
            <span className="font-semibold text-[#060911] dark:text-[#F4F7FC]">
              {member.name}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Session view mode"
            className="flex items-center gap-1 rounded-lg bg-[#E4E9F2] p-1 dark:bg-[#0A1324]"
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'list'
                  ? 'text-white'
                  : 'text-[#394A66] hover:text-[#060911] dark:text-[#B8C5DB]'
              }`}
            >
              {viewMode === 'list' && (
                <motion.span
                  layoutId="sessions-viewmode-pill"
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-md bg-gradient-to-r from-[#04060B] via-[#0E1E3A] to-[#C93B2A] shadow-xs dark:from-[#E24E3B] dark:to-[#BF3525]"
                />
              )}
              <List className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'calendar'
                  ? 'text-white'
                  : 'text-[#394A66] hover:text-[#060911] dark:text-[#B8C5DB]'
              }`}
            >
              {viewMode === 'calendar' && (
                <motion.span
                  layoutId="sessions-viewmode-pill"
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-md bg-gradient-to-r from-[#04060B] via-[#0E1E3A] to-[#C93B2A] shadow-xs dark:from-[#E24E3B] dark:to-[#BF3525]"
                />
              )}
              <Calendar className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Schedule</span>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.text}
            role={banner.type === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
              banner.type === 'error'
                ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
            }`}
          >
            {banner.type === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span className="flex-1">{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-semibold underline underline-offset-2"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {viewMode === 'calendar' ? (
        <section aria-label="Upcoming schedule" className="space-y-4">
          {Object.keys(scheduleGroups).length === 0 ? (
            <div className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-10 text-center dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]">
              <h2 className="font-display text-base font-semibold text-[#060911] dark:text-[#F4F7FC]">
                No upcoming booked sessions
              </h2>
              <p className="mt-1 text-sm text-[#475875] dark:text-[#9AAACA]">
                Book an open time slot from the Marketplace to see it on your schedule.
              </p>
              <InteractiveButton
                type="button"
                variant="primary"
                motionStyle={buttonStyle.motion}
                showSheen={showSheen}
                onClick={onBrowseMarketplace}
                className="mt-4 inline-flex h-10 items-center px-4 text-sm font-semibold"
              >
                Browse Marketplace
              </InteractiveButton>
            </div>
          ) : (
            Object.entries(scheduleGroups).map(([dayKey, daySessions]) => (
              <div
                key={dayKey}
                className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-5 dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]"
              >
                <h2 className="font-display text-base font-semibold text-[#060911] dark:text-[#F4F7FC]">
                  {formatDayHeader(daySessions[0].startTime)}
                </h2>
                <div className="mt-3 divide-y divide-[#E3E8F0] dark:divide-[#1B2D4E]">
                  {daySessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#060911] dark:text-[#F4F7FC]">
                          {s.offerTitle}
                        </p>
                        <p className="text-xs text-[#475875] dark:text-[#9AAACA]">
                          <span className="font-mono-tabular">{s.id}</span> · Mentor:{' '}
                          {s.mentorName} · {s.durationMinutes} min
                        </p>
                      </div>
                      <div className="text-right font-mono-tabular">
                        <p className="font-semibold text-[#060911] dark:text-[#F4F7FC]">
                          {formatTimeOnly(s.startTime)} – {formatTimeOnly(s.endTime)}
                        </p>
                        <p className="text-xs text-[#475875] dark:text-[#9AAACA]">
                          {s.creditsPaid} credits · {formatRelativeTiming(s.startTime, now)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      ) : (
        <>
          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter sessions by status"
              className="flex items-center gap-1 rounded-lg bg-[#E4E9F2] p-1 dark:bg-[#0A1324]"
            >
              {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((tab) => {
                const count =
                  tab === 'All'
                    ? memberSessions.length
                    : memberSessions.filter((s) => s.status === tab).length;
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`relative rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-white'
                        : 'text-[#394A66] hover:text-[#060911] dark:text-[#B8C5DB]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sessions-status-pill"
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-md bg-gradient-to-r from-[#04060B] via-[#0E1E3A] to-[#C93B2A] shadow-xs dark:from-[#E24E3B] dark:to-[#BF3525]"
                      />
                    )}
                    <span className="relative z-10">
                      {tab} ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {visibleSessions.length === 0 ? (
            <div className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-10 text-center dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]">
              <h2 className="font-display text-base font-semibold text-[#060911] dark:text-[#F4F7FC]">
                No {statusFilter === 'All' ? '' : `${statusFilter.toLowerCase()} `}sessions found
              </h2>
              <p className="mt-1.5 text-sm text-[#475875] dark:text-[#9AAACA]">
                Explore the Skill Marketplace to book your next peer learning session.
              </p>
              <InteractiveButton
                type="button"
                variant="primary"
                motionStyle={buttonStyle.motion}
                showSheen={showSheen}
                onClick={onBrowseMarketplace}
                className="mt-4 inline-flex h-10 items-center px-4 text-sm font-semibold"
              >
                Browse Skill Offers
              </InteractiveButton>
            </div>
          ) : (
            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {visibleSessions.map((session, idx) => {
                  const refundPreview = previewCancellationRefund(session, now);
                  const isConfirming = confirmingCancelId === session.id;
                  const draft = ratingDrafts[session.id] ?? { rating: 5, comment: '' };
                  const activeHoverStar = hoveredStars[session.id] ?? 0;
                  const displayStar = activeHoverStar > 0 ? activeHoverStar : draft.rating;

                  return (
                    <motion.article
                      key={session.id}
                      layout="position"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{
                        duration: 0.16,
                        delay: Math.min(idx * 0.02, 0.1),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      data-testid={`session-card-${session.id}`}
                      className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-5 transition-shadow hover:shadow-xs dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#181725]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-[#475875] dark:text-[#9AAACA]">
                            <span className="font-mono-tabular font-semibold text-[#23334D] dark:text-[#CFD9EA]">
                              {session.id}
                            </span>{' '}
                            · {session.category} · {session.durationMinutes} min
                          </p>
                          <h2 className="mt-1 font-display text-lg font-semibold text-[#060911] dark:text-[#F4F7FC]">
                            {session.offerTitle}
                          </h2>
                          <p className="mt-1 text-sm text-[#475875] dark:text-[#CFD9EA]">
                            Mentor: <span className="font-medium">{session.mentorName}</span>
                          </p>
                        </div>

                        <div className="text-right">
                          {renderStatusLabel(session.status)}
                          <p className="mt-1 font-mono-tabular text-sm font-semibold text-[#060911] dark:text-[#F4F7FC]">
                            {session.creditsPaid} credits
                          </p>
                          {session.status === 'Cancelled' && session.refundAmount !== null && (
                            <p className="text-xs font-mono-tabular text-emerald-700 dark:text-emerald-400">
                              Refunded: +{session.refundAmount} cr
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E8F0] pt-3.5 text-xs dark:border-[#1B2D4E]">
                        <div className="font-mono-tabular text-[#475875] dark:text-[#9AAACA]">
                          {formatDateTime(session.startTime)} –{' '}
                          {formatTimeOnly(session.endTime)}{' '}
                          <span className="text-[#72829D] dark:text-[#7D8FAD]">
                            ({formatRelativeTiming(session.startTime, now)})
                          </span>
                        </div>

                        {/* Cancel control strictly for Booked sessions */}
                        {session.status === 'Booked' && !isConfirming && (
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setConfirmingCancelId(session.id)}
                            className="h-9 rounded-[var(--btn-radius,8px)] border border-red-300 bg-white px-3.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 dark:border-red-800 dark:bg-[#0D1A31] dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap shrink-0"
                          >
                            Cancel Session
                          </motion.button>
                        )}
                      </div>

                      {/* Inline 2-hour rule cancellation confirmation */}
                      <AnimatePresence>
                        {session.status === 'Booked' && isConfirming && (
                          <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                            className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-800 dark:bg-amber-950/40"
                          >
                            <p className="font-semibold text-amber-950 dark:text-amber-100">
                              Confirm Cancellation for {session.id}
                            </p>
                            <p className="mt-1 text-xs text-amber-900 dark:text-amber-200">
                              {refundPreview.isFullRefund
                                ? `More than 2 hours before start (${formatRelativeTiming(session.startTime, now)}): you will receive a full refund of ${refundPreview.refundAmount} credits and the slot will reopen.`
                                : `Less than 2 hours before start (${formatRelativeTiming(session.startTime, now)}): per the 2-hour rule, you will receive a 50% rounded-down refund of ${refundPreview.refundAmount} ${refundPreview.refundAmount === 1 ? 'credit' : 'credits'} and the slot will reopen.`}
                            </p>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                onClick={() => handleConfirmCancel(session)}
                                className="h-9 rounded-[var(--btn-radius,8px)] bg-red-700 px-3.5 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap shrink-0"
                              >
                                Confirm Cancel (Refund +{refundPreview.refundAmount} cr)
                              </motion.button>
                              <InteractiveButton
                                type="button"
                                variant="secondary"
                                motionStyle={buttonStyle.motion}
                                onClick={() => setConfirmingCancelId(null)}
                                className="h-9 px-3 text-xs font-medium whitespace-nowrap shrink-0"
                              >
                                Keep Booking
                              </InteractiveButton>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Rating UI for Completed sessions (once only) */}
                      {session.status === 'Completed' && (
                        <div className="mt-4 border-t border-[#E3E8F0] pt-4 dark:border-[#1B2D4E]">
                          {session.rating !== null ? (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-[#D64937] dark:text-[#FF917D]">
                                  <Star className="h-3.5 w-3.5 fill-current" />
                                  {session.rating} / 5
                                </span>
                                {session.reviewComment && (
                                  <span className="text-[#475875] dark:text-[#CFD9EA]">
                                    &ldquo;{session.reviewComment}&rdquo;
                                  </span>
                                )}
                              </div>
                              <span className="text-[#475875] dark:text-[#9AAACA]">
                                Rated (1 rating per session)
                              </span>
                            </motion.div>
                          ) : (
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[#060911] dark:text-[#F4F7FC]">
                                  Rate this completed session (1–5):
                                </span>
                                <div
                                  role="group"
                                  aria-label={`Rating score for ${session.id}`}
                                  onMouseLeave={() =>
                                    setHoveredStars((prev) => ({
                                      ...prev,
                                      [session.id]: 0,
                                    }))
                                  }
                                  className="flex items-center gap-1.5"
                                >
                                  {[1, 2, 3, 4, 5].map((star) => {
                                    const selected = draft.rating === star;
                                    const filled = star <= displayStar;
                                    return (
                                      <motion.button
                                        key={star}
                                        type="button"
                                        whileHover={{ scale: 1.14 }}
                                        whileTap={{ scale: 0.9 }}
                                        onMouseEnter={() =>
                                          setHoveredStars((prev) => ({
                                            ...prev,
                                            [session.id]: star,
                                          }))
                                        }
                                        onClick={() =>
                                          setRatingDrafts((prev) => ({
                                            ...prev,
                                            [session.id]: {
                                              rating: star,
                                              comment: prev[session.id]?.comment ?? '',
                                            },
                                          }))
                                        }
                                        aria-label={`Rate ${star} out of 5 for ${session.id}`}
                                        aria-pressed={selected}
                                        className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                                          filled
                                            ? 'border-[#D64937] bg-[#FBECE9] text-[#C23928] dark:border-[#FF8570]/70 dark:bg-[#2A1822] dark:text-[#FF917D]'
                                            : 'border-[#CBD4E3] bg-white text-[#7D8B9F] hover:border-[#9EB0CE] dark:border-[#253B62] dark:bg-[#0D1A31] dark:text-[#7D8FAD]'
                                        }`}
                                      >
                                        <Star
                                          className={`h-4 w-4 ${filled ? 'fill-current' : ''}`}
                                        />
                                      </motion.button>
                                    );
                                  })}
                                  <span className="ml-1 font-mono-tabular text-xs font-semibold text-[#060911] dark:text-[#F4F7FC]">
                                    {draft.rating}/5
                                  </span>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <label
                                  htmlFor={`review-${session.id}`}
                                  className="sr-only"
                                >
                                  Optional review note
                                </label>
                                <input
                                  id={`review-${session.id}`}
                                  type="text"
                                  placeholder="Optional note on what you learned..."
                                  value={draft.comment}
                                  onChange={(e) =>
                                    setRatingDrafts((prev) => ({
                                      ...prev,
                                      [session.id]: {
                                        rating: prev[session.id]?.rating ?? 5,
                                        comment: e.target.value,
                                      },
                                    }))
                                  }
                                  className="h-9 min-w-[200px] flex-1 rounded-lg border border-[#CBD4E3] bg-white px-3 text-xs text-[#060911] placeholder:text-[#72829D] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
                                />
                                <InteractiveButton
                                  type="button"
                                  variant="primary"
                                  motionStyle={buttonStyle.motion}
                                  showSheen={showSheen}
                                  onClick={() => handleRatingSubmit(session.id)}
                                  className="h-9 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
                                >
                                  Submit Rating
                                </InteractiveButton>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </>
      )}
    </div>
  );
}
