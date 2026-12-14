import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BookingModal } from './components/BookingModal';
import { MarketplaceView } from './components/MarketplaceView';
import { MentorDeskView } from './components/MentorDeskView';
import { MySessionsView } from './components/MySessionsView';
import { type ActiveTab, TopNav } from './components/TopNav';
import { UtilityBar } from './components/UtilityBar';
import { WalletView } from './components/WalletView';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getActiveBookingsForMember,
  getMemberBalance,
  rateSession,
} from './engine/skillswapRules';
import type {
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
} from './types/skillswap';
import {
  type ButtonStyleConfig,
  applyButtonStyleToRoot,
  loadButtonStyle,
} from './utils/buttonCustomization';
import {
  THEME_STORAGE_KEY,
  loadPersistedState,
  resetPersistedState,
  savePersistedState,
} from './utils/storage';

export default function App() {
  const [state, setState] = useState<SkillSwapState>(() => loadPersistedState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('marketplace');
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [buttonStyle] = useState<ButtonStyleConfig>(() => loadButtonStyle());
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(THEME_STORAGE_KEY) !== 'light';
  });

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    applyButtonStyleToRoot(buttonStyle);
  }, [buttonStyle]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [isDark]);

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0];
  const activeBalance = getMemberBalance(state, activeMember.id);
  const activeBookingsCount = getActiveBookingsForMember(
    state,
    activeMember.id
  ).length;

  const selectedOffer: SkillOffer | null =
    selectedOfferId !== null
      ? state.offers.find((o) => o.id === selectedOfferId) ?? null
      : null;

  const handleConfirmBook = (offerId: string, slotId: string) => {
    const result = bookSession(state, {
      learnerId: activeMember.id,
      offerId,
      slotId,
    });
    if (!result.ok) {
      return { ok: false as const, error: result.error };
    }
    setState(result.state);
    return { ok: true as const, booking: result.booking };
  };

  const handleCancelSession = (sessionId: string) => {
    const result = cancelSession(state, {
      memberId: activeMember.id,
      sessionId,
    });
    if (!result.ok) {
      return { ok: false as const, error: result.error };
    }
    setState(result.state);
    return {
      ok: true as const,
      refundAmount: result.refundAmount,
      isFullRefund: result.isFullRefund,
    };
  };

  const handleRateSession = (
    sessionId: string,
    rating: number,
    comment: string
  ) => {
    const result = rateSession(state, {
      learnerId: activeMember.id,
      sessionId,
      rating,
      comment,
    });
    if (!result.ok) {
      return { ok: false as const, error: result.error };
    }
    setState(result.state);
    return { ok: true as const };
  };

  const handleCreateOffer = (input: {
    title: string;
    description: string;
    category: SkillCategory;
    level: SkillLevel;
    durationMinutes: 30 | 60;
    creditCost: number;
    slotStartTimes: number[];
  }) => {
    const result = createOffer(state, {
      mentorId: activeMember.id,
      ...input,
    });
    if (!result.ok) {
      return { ok: false as const, error: result.error };
    }
    setState(result.state);
    return { ok: true as const, offer: result.offer };
  };

  const handleCompleteSession = (sessionId: string) => {
    const result = completeSession(state, {
      mentorId: activeMember.id,
      sessionId,
    });
    if (!result.ok) {
      return { ok: false as const, error: result.error };
    }
    setState(result.state);
    return { ok: true as const, earnedCredits: result.earnedCredits };
  };

  const handleResetDemo = () => {
    const fresh = resetPersistedState();
    setState(fresh);
    setSelectedOfferId(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-canvas-gradient text-[#060911] dark:text-[#F4F7FC]">
        <TopNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          members={state.members}
          activeMemberId={activeMember.id}
          onChangeMember={(memberId) => {
            setState((prev) => ({ ...prev, activeMemberId: memberId }));
            setSelectedOfferId(null);
          }}
          getBalance={(memberId) => getMemberBalance(state, memberId)}
          rollNumber={state.rollNumber}
        />

        <UtilityBar
          member={activeMember}
          balance={activeBalance}
          activeBookingsCount={activeBookingsCount}
          isDark={isDark}
          buttonStyle={buttonStyle}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onResetDemo={handleResetDemo}
        />

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'marketplace' && (
                <MarketplaceView
                  state={state}
                  buttonStyle={buttonStyle}
                  onSelectOfferForBooking={(offer) => setSelectedOfferId(offer.id)}
                  onGoToMentorDesk={() => setActiveTab('mentor')}
                />
              )}

              {activeTab === 'wallet' && (
                <WalletView
                  key={activeMember.id}
                  state={state}
                  member={activeMember}
                  buttonStyle={buttonStyle}
                  onBrowseMarketplace={() => setActiveTab('marketplace')}
                />
              )}

              {activeTab === 'sessions' && (
                <MySessionsView
                  key={activeMember.id}
                  state={state}
                  member={activeMember}
                  buttonStyle={buttonStyle}
                  onCancelSession={handleCancelSession}
                  onRateSession={handleRateSession}
                  onBrowseMarketplace={() => setActiveTab('marketplace')}
                />
              )}

              {activeTab === 'mentor' && (
                <MentorDeskView
                  key={activeMember.id}
                  state={state}
                  member={activeMember}
                  buttonStyle={buttonStyle}
                  onCreateOffer={handleCreateOffer}
                  onCompleteSession={handleCompleteSession}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="mt-12 border-t border-[#D5DCE8] bg-gradient-to-r from-[#F3F6FB] via-[#FFFFFF] to-[#F9ECEA] dark:border-[#182844] dark:bg-gradient-to-r dark:from-[#020306] dark:via-[#060E1E] dark:to-[#130D16]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-[#475875] sm:px-6 lg:px-8 dark:text-[#9AAACA]">
            <p>
              SkillSwap · Peer Skill Exchange &amp; Time-Credit Platform · Roll No:{' '}
              <span className="font-mono-tabular font-semibold text-[#060911] dark:text-[#F4F7FC]">
                {state.rollNumber}
              </span>
            </p>
            <p>Sample fictional members and offers · Persisted in browser localStorage</p>
          </div>
        </footer>

        <BookingModal
          offer={selectedOffer}
          activeMemberName={activeMember.name}
          activeMemberId={activeMember.id}
          memberBalance={activeBalance}
          activeBookingsCount={activeBookingsCount}
          buttonStyle={buttonStyle}
          onClose={() => setSelectedOfferId(null)}
          onConfirmBook={handleConfirmBook}
          onGoToSessions={() => setActiveTab('sessions')}
        />
      </div>
    </MotionConfig>
  );
}
