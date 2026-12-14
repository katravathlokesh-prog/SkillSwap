import { AlertCircle, Check, CheckCircle2, Clock, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { MAX_ACTIVE_BOOKINGS } from '../engine/skillswapRules';
import type { BookingSession, SkillOffer, TimeSlot } from '../types/skillswap';
import type { ButtonStyleConfig } from '../utils/buttonCustomization';
import { formatDateTime, formatTimeOnly } from '../utils/formatters';
import { InteractiveButton } from './InteractiveButton';

interface BookingModalProps {
  offer: SkillOffer | null;
  activeMemberName: string;
  activeMemberId: string;
  memberBalance: number;
  activeBookingsCount: number;
  buttonStyle: ButtonStyleConfig;
  onClose: () => void;
  onConfirmBook: (
    offerId: string,
    slotId: string
  ) => { ok: true; booking: BookingSession } | { ok: false; error: string };
  onGoToSessions: () => void;
}

export function BookingModal({
  offer,
  activeMemberName,
  activeMemberId,
  memberBalance,
  activeBookingsCount,
  buttonStyle,
  onClose,
  onConfirmBook,
  onGoToSessions,
}: BookingModalProps) {
  const showSheen = buttonStyle.finish === 'sheen';
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorShakeKey, setErrorShakeKey] = useState(0);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingSession | null>(
    null
  );

  const offerId = offer?.id ?? null;

  useEffect(() => {
    if (!offer) return;
    const now = Date.now();
    const firstOpen = offer.slots.find((s) => !s.isBooked && s.startTime > now);
    setSelectedSlotId(firstOpen ? firstOpen.id : offer.slots[0]?.id ?? '');
    setErrorMessage(null);
    setConfirmedBooking(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerId]);

  useEffect(() => {
    if (!offer) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [offer, onClose]);

  const now = Date.now();
  const isOwnOffer = offer ? offer.mentorId === activeMemberId : false;
  const sortedSlots = offer
    ? [...offer.slots].sort((a, b) => a.startTime - b.startTime)
    : [];

  const getSlotLabel = (slot: TimeSlot) => {
    if (slot.isBooked) return 'Booked';
    if (slot.startTime <= now) return 'Past';
    return 'Available';
  };

  const handleBookClick = () => {
    if (!offer) return;
    if (!selectedSlotId) {
      setErrorMessage('Please select a time slot first.');
      setErrorShakeKey((k) => k + 1);
      return;
    }
    const result = onConfirmBook(offer.id, selectedSlotId);
    if (!result.ok) {
      setErrorMessage(result.error);
      setErrorShakeKey((k) => k + 1);
      return;
    }
    setErrorMessage(null);
    setConfirmedBooking(result.booking);
  };

  return (
    <AnimatePresence>
      {offer && (
        <motion.div
          key="booking-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04060B]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <motion.div
            key={`booking-panel-${offer.id}`}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F5F7FC] to-[#F9ECEA] p-6 shadow-xl dark:border-[#22365C] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0C1930] dark:to-[#191624]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E3E8F0] pb-4 dark:border-[#1B2D4E]">
              <div>
                <p className="text-xs font-medium text-[#475875] dark:text-[#9AAACA]">
                  {offer.category} · {offer.level} · {offer.durationMinutes} min
                </p>
                <h2
                  id="booking-modal-title"
                  className="mt-1 font-display text-xl font-bold text-[#060911] dark:text-[#F4F7FC]"
                >
                  {offer.title}
                </h2>
                <p className="mt-1 text-sm text-[#394A66] dark:text-[#CFD9EA]">
                  Mentor: <span className="font-semibold">{offer.mentorName}</span>
                </p>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                aria-label="Close booking dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#CBD4E3] text-[#394A66] hover:bg-[#EEF2F9] dark:border-[#253B62] dark:text-[#CFD9EA] dark:hover:bg-[#15284A]"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>

            <AnimatePresence mode="wait">
              {confirmedBooking ? (
                <motion.div
                  key="confirmed-state"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-5 space-y-5"
                >
                  <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
                    <div className="flex items-start gap-3">
                      <div className="relative mt-0.5 shrink-0">
                        <motion.span
                          aria-hidden="true"
                          initial={{ scale: 0.8, opacity: 0.65 }}
                          animate={{ scale: 1.75, opacity: 0 }}
                          transition={{ duration: 0.65, ease: 'easeOut' }}
                          className="absolute inset-0 rounded-full border border-emerald-500"
                        />
                        <motion.div
                          initial={{ scale: 0.5, rotate: -18 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                        >
                          <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                        </motion.div>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-emerald-950 dark:text-emerald-100">
                          Session Confirmed
                        </h3>
                        <p className="mt-1 text-sm text-emerald-900 dark:text-emerald-200">
                          Booking ID:{' '}
                          <span className="font-mono-tabular font-bold">
                            {confirmedBooking.id}
                          </span>
                        </p>
                        <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">
                          {formatDateTime(confirmedBooking.startTime)} –{' '}
                          {formatTimeOnly(confirmedBooking.endTime)} ·{' '}
                          <span className="font-mono-tabular font-semibold">
                            {confirmedBooking.creditsPaid} credits
                          </span>{' '}
                          deducted from {activeMemberName}&apos;s wallet.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <InteractiveButton
                      type="button"
                      variant="secondary"
                      motionStyle={buttonStyle.motion}
                      onClick={onClose}
                      className="h-10 px-4 text-sm font-medium whitespace-nowrap shrink-0"
                    >
                      Back to Marketplace
                    </InteractiveButton>
                    <InteractiveButton
                      type="button"
                      variant="primary"
                      motionStyle={buttonStyle.motion}
                      showSheen={showSheen}
                      onClick={() => {
                        onClose();
                        onGoToSessions();
                      }}
                      className="h-10 px-4 text-sm font-semibold whitespace-nowrap shrink-0"
                    >
                      View in My Sessions
                    </InteractiveButton>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="slot-selection-state"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="mt-4 space-y-5"
                >
                  <p className="text-sm leading-relaxed text-[#394A66] dark:text-[#CFD9EA]">
                    {offer.description}
                  </p>

                  {/* Member booking eligibility summary */}
                  <div className="grid grid-cols-3 gap-3 rounded-lg border border-[#D5DCE8] bg-[#EEF2F9] p-3 text-xs dark:border-[#1E3154] dark:bg-[#060B15]">
                    <div>
                      <span className="block text-[#475875] dark:text-[#9AAACA]">
                        Session Cost
                      </span>
                      <span className="mt-0.5 block font-mono-tabular text-sm font-semibold text-[#060911] dark:text-[#F4F7FC]">
                        {offer.creditCost} credits
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#475875] dark:text-[#9AAACA]">
                        Your Balance
                      </span>
                      <span className="mt-0.5 block font-mono-tabular text-sm font-semibold text-[#060911] dark:text-[#F4F7FC]">
                        {memberBalance} credits
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#475875] dark:text-[#9AAACA]">
                        Active Bookings
                      </span>
                      <span className="mt-0.5 block font-mono-tabular text-sm font-semibold text-[#060911] dark:text-[#F4F7FC]">
                        {activeBookingsCount} / {MAX_ACTIVE_BOOKINGS}
                      </span>
                    </div>
                  </div>

                  {isOwnOffer && (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        This is your own skill offer. Members cannot book their own offers.
                      </span>
                    </div>
                  )}

                  <div>
                    <h3 className="text-sm font-semibold text-[#060911] dark:text-[#F4F7FC]">
                      Select a Time Slot (Next 7 Days)
                    </h3>
                    <div className="mt-2.5 space-y-2">
                      {sortedSlots.map((slot) => {
                        const statusLabel = getSlotLabel(slot);
                        const isAvailable = statusLabel === 'Available';
                        const isSelected = selectedSlotId === slot.id;

                        return (
                          <motion.button
                            key={slot.id}
                            type="button"
                            whileHover={{ x: 2 }}
                            whileTap={{ scale: 0.99 }}
                            transition={{ duration: 0.12 }}
                            onClick={() => {
                              setSelectedSlotId(slot.id);
                              setErrorMessage(null);
                            }}
                            aria-pressed={isSelected}
                            className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                              isSelected
                                ? 'border-[#C93B2A] bg-[#FBECE9] text-[#060911] dark:border-[#FF8570] dark:bg-[#241621] dark:text-[#F4F7FC]'
                                : 'border-[#D5DCE8] bg-white text-[#23334D] hover:border-[#9EB0CE] dark:border-[#1E3154] dark:bg-[#070C17] dark:text-[#CFD9EA] dark:hover:border-[#345285]'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              {isSelected ? (
                                <motion.span
                                  initial={{ scale: 0.5 }}
                                  animate={{ scale: 1 }}
                                  transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                                  className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-r from-[#E24E3B] to-[#BF3525] text-white"
                                >
                                  <Check className="h-2.5 w-2.5" />
                                </motion.span>
                              ) : (
                                <Clock className="h-4 w-4 shrink-0 text-[#72829D]" />
                              )}
                              <span className="font-mono-tabular font-medium">
                                {formatDateTime(slot.startTime)} –{' '}
                                {formatTimeOnly(slot.endTime)}
                              </span>
                            </span>
                            <span
                              className={`text-xs font-semibold whitespace-nowrap ${
                                isAvailable
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-[#64748E] dark:text-[#8496B3]'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <AnimatePresence>
                    {errorMessage && (
                      <motion.div
                        key={errorShakeKey}
                        role="alert"
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: [0, -6, 6, -4, 4, 0] }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.28 }}
                        className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
                        <span>{errorMessage}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex items-center justify-end gap-3 border-t border-[#E3E8F0] pt-4 dark:border-[#1B2D4E]">
                    <InteractiveButton
                      type="button"
                      variant="secondary"
                      motionStyle={buttonStyle.motion}
                      onClick={onClose}
                      className="h-10 px-4 text-sm font-medium whitespace-nowrap shrink-0"
                    >
                      Cancel
                    </InteractiveButton>
                    <InteractiveButton
                      type="button"
                      variant="primary"
                      motionStyle={buttonStyle.motion}
                      showSheen={showSheen}
                      onClick={handleBookClick}
                      className="h-10 px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E24E3B] whitespace-nowrap shrink-0"
                    >
                      Confirm Booking ({offer.creditCost} cr)
                    </InteractiveButton>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
