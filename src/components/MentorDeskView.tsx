import { AlertCircle, CheckCircle2, Plus, Star, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  getOfferStats,
} from '../engine/skillswapRules';
import type {
  Member,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
} from '../types/skillswap';
import type { ButtonStyleConfig } from '../utils/buttonCustomization';
import {
  formatDateTime,
  formatRelativeTiming,
  formatTimeOnly,
} from '../utils/formatters';
import { InteractiveButton } from './InteractiveButton';

interface MentorDeskViewProps {
  state: SkillSwapState;
  member: Member;
  buttonStyle: ButtonStyleConfig;
  onCreateOffer: (input: {
    title: string;
    description: string;
    category: SkillCategory;
    level: SkillLevel;
    durationMinutes: 30 | 60;
    creditCost: number;
    slotStartTimes: number[];
  }) => { ok: true; offer: SkillOffer } | { ok: false; error: string };
  onCompleteSession: (
    sessionId: string
  ) => { ok: true; earnedCredits: number } | { ok: false; error: string };
}

function toLocalDateTimeInputValue(timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function MentorDeskView({
  state,
  member,
  buttonStyle,
  onCreateOffer,
  onCompleteSession,
}: MentorDeskViewProps) {
  const showSheen = buttonStyle.finish === 'sheen';
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState<30 | 60>(60);
  const [creditCost, setCreditCost] = useState<string>('3');
  const [slotInput, setSlotInput] = useState<string>(() =>
    toLocalDateTimeInputValue(Date.now() + 24 * 60 * 60 * 1000)
  );
  const [slots, setSlots] = useState<number[]>([]);
  const [formBanner, setFormBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [bookingBanner, setBookingBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const now = Date.now();
  const mentorOffers = state.offers.filter((o) => o.mentorId === member.id);
  const incomingBookings = state.sessions
    .filter((s) => s.mentorId === member.id)
    .sort((a, b) => a.startTime - b.startTime);

  const handleAddSlot = () => {
    if (!slotInput) {
      setFormBanner({
        type: 'error',
        text: 'Please choose a valid date and time before adding a slot.',
      });
      return;
    }
    const parsed = new Date(slotInput).getTime();
    if (!Number.isFinite(parsed)) {
      setFormBanner({
        type: 'error',
        text: 'Invalid date/time format.',
      });
      return;
    }
    if (parsed <= Date.now()) {
      setFormBanner({
        type: 'error',
        text: 'Invalid time slot: Please choose a date and time in the future.',
      });
      return;
    }
    if (slots.includes(parsed)) {
      setFormBanner({
        type: 'error',
        text: 'This exact time slot is already added.',
      });
      return;
    }
    setSlots((prev) => [...prev, parsed].sort((a, b) => a - b));
    setFormBanner(null);
  };

  const handleQuickAddPreset = (hoursAhead: number) => {
    const base = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
    base.setMinutes(0, 0, 0);
    const ts = base.getTime();
    if (!slots.includes(ts)) {
      setSlots((prev) => [...prev, ts].sort((a, b) => a - b));
      setFormBanner(null);
    }
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const numericCost = Number(creditCost);
    const res = onCreateOffer({
      title,
      description,
      category,
      level,
      durationMinutes,
      creditCost: numericCost,
      slotStartTimes: slots,
    });
    if (!res.ok) {
      setFormBanner({ type: 'error', text: res.error });
      return;
    }
    setFormBanner({
      type: 'success',
      text: `Published "${res.offer.title}" with ${res.offer.slots.length} open ${res.offer.slots.length === 1 ? 'slot' : 'slots'} at ${res.offer.creditCost} credits.`,
    });
    setTitle('');
    setDescription('');
    setSlots([]);
  };

  const handleMarkComplete = (sessionId: string) => {
    const res = onCompleteSession(sessionId);
    if (!res.ok) {
      setBookingBanner({ type: 'error', text: res.error });
      return;
    }
    setBookingBanner({
      type: 'success',
      text: `Session ${sessionId} marked Completed. +${res.earnedCredits} credits added to ${member.name}'s wallet.`,
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#060911] dark:text-[#F4F7FC]">
          Mentor Desk
        </h1>
        <p className="mt-1 text-sm text-[#475875] dark:text-[#9AAACA]">
          Publish new skill offers and confirm completed sessions for{' '}
          <span className="font-semibold text-[#060911] dark:text-[#F4F7FC]">
            {member.name}
          </span>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Create Offer Form */}
        <section
          aria-labelledby="create-offer-heading"
          className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-6 dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#181725] lg:col-span-5"
        >
          <h2
            id="create-offer-heading"
            className="font-display text-lg font-semibold text-[#060911] dark:text-[#F4F7FC]"
          >
            Create a Skill Offer
          </h2>
          <p className="mt-1 text-xs text-[#475875] dark:text-[#9AAACA]">
            Credit cost must be 1–5 credits with at least one future time slot.
          </p>

          <form onSubmit={handleSubmitOffer} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="offer-title"
                className="mb-1 block text-xs font-semibold text-[#23334D] dark:text-[#CFD9EA]"
              >
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Docker & Compose Workshop"
                className="h-10 w-full rounded-lg border border-[#CBD4E3] bg-white px-3 text-sm text-[#060911] placeholder:text-[#72829D] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
              />
            </div>

            <div>
              <label
                htmlFor="offer-description"
                className="mb-1 block text-xs font-semibold text-[#23334D] dark:text-[#CFD9EA]"
              >
                What Learners Will Cover
              </label>
              <textarea
                id="offer-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe prerequisites and outcomes..."
                className="w-full rounded-lg border border-[#CBD4E3] bg-white p-3 text-sm text-[#060911] placeholder:text-[#72829D] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-category"
                  className="mb-1 block text-xs font-semibold text-[#23334D] dark:text-[#CFD9EA]"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="h-10 w-full rounded-lg border border-[#CBD4E3] bg-white px-3 text-sm text-[#060911] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
                >
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="mb-1 block text-xs font-semibold text-[#23334D] dark:text-[#CFD9EA]"
                >
                  Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="h-10 w-full rounded-lg border border-[#CBD4E3] bg-white px-3 text-sm text-[#060911] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-duration"
                  className="mb-1 block text-xs font-semibold text-[#23334D] dark:text-[#CFD9EA]"
                >
                  Duration
                </label>
                <select
                  id="offer-duration"
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(Number(e.target.value) as 30 | 60)
                  }
                  className="h-10 w-full rounded-lg border border-[#CBD4E3] bg-white px-3 text-sm text-[#060911] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-cost"
                  className="mb-1 block text-xs font-semibold text-[#23334D] dark:text-[#CFD9EA]"
                >
                  Credit Cost (1–5)
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  value={creditCost}
                  onChange={(e) => setCreditCost(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#CBD4E3] bg-white px-3 font-mono-tabular text-sm text-[#060911] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
                />
              </div>
            </div>

            {/* Time Slot Builder */}
            <div className="space-y-2.5 border-t border-[#E3E8F0] pt-4 dark:border-[#1B2D4E]">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="slot-datetime"
                  className="text-xs font-semibold text-[#23334D] dark:text-[#CFD9EA]"
                >
                  Time Slots (Next 7 Days)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickAddPreset(26)}
                    className="text-xs font-semibold text-[#C23928] hover:underline dark:text-[#FF8C78]"
                  >
                    +1 Day
                  </button>
                  <span className="text-[#CBD4E3] dark:text-[#314A75]">·</span>
                  <button
                    type="button"
                    onClick={() => handleQuickAddPreset(50)}
                    className="text-xs font-semibold text-[#C23928] hover:underline dark:text-[#FF8C78]"
                  >
                    +2 Days
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="slot-datetime"
                  type="datetime-local"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-[#CBD4E3] bg-white px-3 font-mono-tabular text-xs text-[#060911] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
                />
                <InteractiveButton
                  type="button"
                  variant="secondary"
                  motionStyle={buttonStyle.motion}
                  onClick={handleAddSlot}
                  className="inline-flex h-10 items-center gap-1 px-3 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Slot</span>
                </InteractiveButton>
              </div>

              {slots.length === 0 ? (
                <p className="text-xs text-[#475875] dark:text-[#9AAACA]">
                  No time slots added yet. Add at least one slot before publishing.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  <AnimatePresence initial={false}>
                    {slots.map((ts) => (
                      <motion.li
                        key={ts}
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -8 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="flex items-center justify-between rounded-lg border border-[#D5DCE8] bg-[#EEF2F9] px-3 py-2 text-xs dark:border-[#1E3154] dark:bg-[#060B15]"
                      >
                        <span className="font-mono-tabular text-[#060911] dark:text-[#F4F7FC]">
                          {formatDateTime(ts)} – {formatTimeOnly(ts + durationMinutes * 60000)}
                        </span>
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.12 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => setSlots((prev) => prev.filter((s) => s !== ts))}
                          aria-label={`Remove slot ${formatDateTime(ts)}`}
                          className="text-red-700 hover:text-red-800 dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </motion.button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            <AnimatePresence>
              {formBanner && (
                <motion.div
                  key={formBanner.text}
                  role={formBanner.type === 'error' ? 'alert' : 'status'}
                  initial={{ opacity: 0, x: formBanner.type === 'error' ? -6 : 0, y: formBanner.type === 'success' ? -6 : 0 }}
                  animate={{
                    opacity: 1,
                    x: formBanner.type === 'error' ? [0, -5, 5, -3, 3, 0] : 0,
                    y: 0,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                    formBanner.type === 'error'
                      ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                  }`}
                >
                  {formBanner.type === 'error' ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{formBanner.text}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <InteractiveButton
              type="submit"
              variant="primary"
              motionStyle={buttonStyle.motion}
              showSheen={showSheen}
              className="h-10 w-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E24E3B]"
            >
              Publish Skill Offer
            </InteractiveButton>
          </form>
        </section>

        {/* Right: Incoming Bookings + My Offers */}
        <div className="space-y-8 lg:col-span-7">
          <section aria-labelledby="incoming-bookings-heading" className="space-y-4">
            <div>
              <h2
                id="incoming-bookings-heading"
                className="font-display text-lg font-semibold text-[#060911] dark:text-[#F4F7FC]"
              >
                Bookings on Your Offers
              </h2>
              <p className="mt-0.5 text-xs text-[#475875] dark:text-[#9AAACA]">
                Sorted by start time. Credits move to your wallet only after you mark a session
                Completed (allowed after its start time).
              </p>
            </div>

            <AnimatePresence>
              {bookingBanner && (
                <motion.div
                  key={bookingBanner.text}
                  role={bookingBanner.type === 'error' ? 'alert' : 'status'}
                  initial={{ opacity: 0, x: bookingBanner.type === 'error' ? -6 : 0, y: bookingBanner.type === 'success' ? -6 : 0 }}
                  animate={{
                    opacity: 1,
                    x: bookingBanner.type === 'error' ? [0, -5, 5, -3, 3, 0] : 0,
                    y: 0,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
                    bookingBanner.type === 'error'
                      ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                  }`}
                >
                  {bookingBanner.type === 'error' ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span className="flex-1">{bookingBanner.text}</span>
                  <button
                    type="button"
                    onClick={() => setBookingBanner(null)}
                    className="text-xs font-semibold underline underline-offset-2"
                  >
                    Dismiss
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {incomingBookings.length === 0 ? (
              <div className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-8 text-center dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]">
                <h3 className="font-display text-base font-semibold text-[#060911] dark:text-[#F4F7FC]">
                  No bookings on your offers yet
                </h3>
                <p className="mt-1 text-sm text-[#475875] dark:text-[#9AAACA]">
                  When peers book one of your open time slots, it will appear here sorted by
                  start time.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {incomingBookings.map((booking, idx) => {
                  const hasStarted = now >= booking.startTime;
                  return (
                    <motion.article
                      key={booking.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, delay: Math.min(idx * 0.02, 0.1) }}
                      whileHover={{ y: -2 }}
                      data-testid={`mentor-booking-${booking.id}`}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-4 transition-shadow hover:shadow-xs dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#181725]"
                    >
                      <div className="space-y-1">
                        <p className="text-xs text-[#475875] dark:text-[#9AAACA]">
                          <span className="font-mono-tabular font-semibold text-[#23334D] dark:text-[#CFD9EA]">
                            {booking.id}
                          </span>{' '}
                          · Learner:{' '}
                          <span className="font-medium text-[#060911] dark:text-[#F4F7FC]">
                            {booking.learnerName}
                          </span>{' '}
                          ·{' '}
                          <span className="font-mono-tabular">
                            +{booking.creditsPaid} cr
                          </span>
                        </p>
                        <h3 className="font-display text-base font-semibold text-[#060911] dark:text-[#F4F7FC]">
                          {booking.offerTitle}
                        </h3>
                        <p className="font-mono-tabular text-xs text-[#475875] dark:text-[#9AAACA]">
                          {formatDateTime(booking.startTime)} ({formatRelativeTiming(booking.startTime, now)})
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        {booking.status === 'Booked' ? (
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => handleMarkComplete(booking.id)}
                            className={`h-9 rounded-[var(--btn-radius,8px)] px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              hasStarted
                                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                : 'border border-[#CBD4E3] bg-[#EEF2F9] text-[#060911] hover:bg-[#E1E8F5] dark:border-[#253B62] dark:bg-[#0D1A31] dark:text-[#F4F7FC] dark:hover:bg-[#15284A]'
                            }`}
                          >
                            Mark Completed
                          </motion.button>
                        ) : (
                          <span
                            className={`text-xs font-semibold ${
                              booking.status === 'Completed'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-[#475875] dark:text-[#9AAACA]'
                            }`}
                          >
                            {booking.status}
                          </span>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Mentor's Published Offers */}
          <section aria-labelledby="my-offers-heading" className="space-y-3">
            <h2
              id="my-offers-heading"
              className="font-display text-lg font-semibold text-[#060911] dark:text-[#F4F7FC]"
            >
              Your Listed Offers ({mentorOffers.length})
            </h2>
            {mentorOffers.length === 0 ? (
              <p className="text-sm text-[#475875] dark:text-[#9AAACA]">
                You haven&apos;t listed any offers yet. Use the form to create your first offer.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {mentorOffers.map((offer) => {
                  const stats = getOfferStats(offer, state.sessions, now);
                  return (
                    <div
                      key={offer.id}
                      className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-4 dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]"
                    >
                      <p className="text-xs text-[#475875] dark:text-[#9AAACA]">
                        {offer.category} · {offer.level} · {offer.durationMinutes} min
                      </p>
                      <h3 className="mt-1 font-display text-sm font-semibold text-[#060911] dark:text-[#F4F7FC]">
                        {offer.title}
                      </h3>
                      <div className="mt-3 flex items-center justify-between border-t border-[#E3E8F0] pt-2.5 text-xs dark:border-[#1B2D4E]">
                        <span className="font-mono-tabular font-semibold text-[#060911] dark:text-[#F4F7FC]">
                          {offer.creditCost} cr · {stats.openSlotsCount}/{stats.totalSlotsCount}{' '}
                          open
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular text-[#475875] dark:text-[#9AAACA]">
                          <Star className="h-3 w-3 text-[#D64937] dark:text-[#FF917D]" />
                          {stats.averageRating !== null
                            ? `${stats.averageRating.toFixed(1)} (${stats.ratingCount})`
                            : 'No ratings'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
