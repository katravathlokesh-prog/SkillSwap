import { ArrowRight, Search, Star, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  filterAndSortOffers,
  getOfferStats,
  getRecommendedOffers,
  getTopMentorsLeaderboard,
} from '../engine/skillswapRules';
import type {
  MarketplaceFilters,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  SortOption,
} from '../types/skillswap';
import type { ButtonStyleConfig } from '../utils/buttonCustomization';
import { AnimatedNumber } from './AnimatedNumber';
import { InteractiveAnchor, InteractiveButton } from './InteractiveButton';
import { SpotlightCard } from './SpotlightCard';

interface MarketplaceViewProps {
  state: SkillSwapState;
  buttonStyle: ButtonStyleConfig;
  onSelectOfferForBooking: (offer: SkillOffer) => void;
  onGoToMentorDesk: () => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_peer_exchange_1797239007490.jpg';

const CREDIT_CYCLE_STEPS = [
  {
    id: 'book',
    step: '01',
    title: 'Book (-cr)',
    detail:
      'Credits deduct when you reserve a slot. Cancel >= 2h early for 100% back, or < 2h for 50%.',
  },
  {
    id: 'exchange',
    step: '02',
    title: '1-on-1 Session',
    detail:
      'Learn live in a 30- or 60-minute slot. Time-overlap checks and a 3-booking cap keep schedules fair.',
  },
  {
    id: 'earn',
    step: '03',
    title: 'Earn (+cr)',
    detail:
      'Credits reach the mentor’s wallet ledger only after the session starts and is marked Completed.',
  },
] as const;

export function MarketplaceView({
  state,
  buttonStyle,
  onSelectOfferForBooking,
  onGoToMentorDesk,
}: MarketplaceViewProps) {
  const showSheen = buttonStyle.finish === 'sheen';
  const [filters, setFilters] = useState<MarketplaceFilters>({
    search: '',
    category: 'All',
    level: 'All',
    sort: 'featured',
  });
  const [activeCycleIdx, setActiveCycleIdx] = useState<number>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const now = Date.now();
  const filteredOffers = filterAndSortOffers(state.offers, state.sessions, filters, now);
  const recommendedOffers = getRecommendedOffers(state, state.activeMemberId, now);
  const leaderboard = getTopMentorsLeaderboard(state);

  const openOffersCount = state.offers.filter(
    (o) => !getOfferStats(o, state.sessions, now).isFullyBooked
  ).length;
  const completedCount = state.sessions.filter((s) => s.status === 'Completed').length;

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.category !== 'All' ||
    filters.level !== 'All' ||
    filters.sort !== 'featured';

  const resetFilters = () => {
    setFilters({
      search: '',
      category: 'All',
      level: 'All',
      sort: 'featured',
    });
  };

  return (
    <div className="space-y-10">
      {/* Landing Hero Section */}
      <section aria-labelledby="hero-heading" className="space-y-4">
        <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-[#1E3256] bg-gradient-to-br from-[#04060B] via-[#0B172E] to-[#231622] text-[#F4F7FC] shadow-sm lg:grid-cols-12">
          <div className="relative flex flex-col justify-between bg-gradient-to-tr from-[#04060B]/85 via-transparent to-[#E24E3B]/20 p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-medium text-[#FFB3A5]">
                Peer Skill Exchange &amp; Time-Credit Platform · Student Roll No:{' '}
                <span className="font-mono-tabular font-semibold text-white">
                  {state.rollNumber}
                </span>
              </p>
              <h1
                id="hero-heading"
                className="mt-3 font-display text-3xl font-bold tracking-tight text-white text-balance sm:text-4xl"
              >
                Teach an hour. Learn an hour. Keep every credit honest.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#CBD5E6] sm:text-base">
                Every student joins with 10 time credits. Book verified 30- or 60-minute peer
                sessions, earn credits when you mentor, and track every booking and refund in an
                exact ledger.
              </p>

              {/* Interactive 3-Step Time-Credit Cycle */}
              <div className="mt-5 rounded-xl border border-[#24395F] bg-[#060C1A]/85 p-3">
                <div
                  role="tablist"
                  aria-label="How SkillSwap credits flow"
                  className="grid grid-cols-3 gap-1.5"
                >
                  {CREDIT_CYCLE_STEPS.map((item, idx) => {
                    const isSelected = activeCycleIdx === idx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveCycleIdx(idx)}
                        className={`relative rounded-lg px-2.5 py-2 text-left transition-colors ${
                          isSelected
                            ? 'text-white'
                            : 'text-[#9AAACA] hover:text-white'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="hero-cycle-highlight"
                            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-lg border border-[#E24E3B]/60 bg-gradient-to-r from-[#0E1E3A] to-[#4A1C21]"
                          />
                        )}
                        <span className="relative z-10 flex flex-col items-start gap-0.5 text-[11px] leading-tight font-semibold sm:flex-row sm:items-center sm:gap-1.5 sm:text-xs">
                          <span className="font-mono-tabular text-[#FF8C78]">
                            {item.step}
                          </span>
                          <span>{item.title}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={CREDIT_CYCLE_STEPS[activeCycleIdx].id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="mt-2 px-1 text-xs leading-relaxed text-[#CBD5E6]"
                  >
                    {CREDIT_CYCLE_STEPS[activeCycleIdx].detail}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <InteractiveAnchor
                variant="primary"
                motionStyle={buttonStyle.motion}
                showSheen={showSheen}
                href="#marketplace-catalog"
                className="inline-flex h-10 items-center justify-center px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8570] whitespace-nowrap shrink-0"
              >
                <span>Browse Skill Offers</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </InteractiveAnchor>
              <InteractiveButton
                type="button"
                variant="secondary"
                motionStyle={buttonStyle.motion}
                onClick={onGoToMentorDesk}
                className="inline-flex h-10 items-center justify-center !border-[#304A76] !bg-[#0B172D]/90 px-4 text-sm font-semibold !text-[#F4F7FC] hover:!bg-[#132645] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8570] whitespace-nowrap shrink-0"
              >
                Offer a Skill
              </InteractiveButton>
            </div>
          </div>

          <div className="group relative min-h-[220px] overflow-hidden bg-[#081224] lg:col-span-5">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Two students collaborating across a studio table with laptops, a sketchbook, and an acoustic guitar"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] lg:h-full"
              />
            ) : (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center bg-gradient-to-br from-[#04060B] via-[#0E1E3A] to-[#E24E3B]/35 p-6 text-center">
                <span className="font-display text-lg font-semibold text-white">
                  Campus Peer Exchange
                </span>
                <span className="mt-1 text-xs text-[#FFB3A5]">
                  1-on-1 Skill Sessions · Time-Credit Ledger
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Full-width 4-column summary strip below hero split */}
        <div className="grid grid-cols-2 divide-y divide-[#D5DCE8] overflow-hidden rounded-xl border border-[#D5DCE8] bg-gradient-to-r from-[#FFFFFF] via-[#F4F7FC] to-[#F9ECEA] dark:divide-[#1B2D4E] dark:border-[#1B2D4E] dark:bg-gradient-to-r dark:from-[#060911] dark:via-[#0B172D] dark:to-[#1B1624] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4 transition-colors hover:bg-[#EEF2F9]/75 dark:hover:bg-[#122444]/60">
            <p className="text-xs font-medium text-[#475875] dark:text-[#9AAACA]">
              Listed Offers
            </p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-[#060911] dark:text-[#F4F7FC]">
              <AnimatedNumber value={state.offers.length} />{' '}
              <span className="text-xs font-normal text-[#475875] dark:text-[#9AAACA]">
                ({openOffersCount} open)
              </span>
            </p>
          </div>
          <div className="p-4 transition-colors hover:bg-[#EEF2F9]/75 dark:hover:bg-[#122444]/60">
            <p className="text-xs font-medium text-[#475875] dark:text-[#9AAACA]">
              Starting Credits
            </p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-[#060911] dark:text-[#F4F7FC]">
              10 cr{' '}
              <span className="text-xs font-normal text-[#475875] dark:text-[#9AAACA]">
                per member
              </span>
            </p>
          </div>
          <div className="p-4 transition-colors hover:bg-[#EEF2F9]/75 dark:hover:bg-[#122444]/60">
            <p className="text-xs font-medium text-[#475875] dark:text-[#9AAACA]">
              Booking Cap
            </p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-[#060911] dark:text-[#F4F7FC]">
              3 max{' '}
              <span className="text-xs font-normal text-[#475875] dark:text-[#9AAACA]">
                active sessions
              </span>
            </p>
          </div>
          <div className="p-4 transition-colors hover:bg-[#EEF2F9]/75 dark:hover:bg-[#122444]/60">
            <p className="text-xs font-medium text-[#475875] dark:text-[#9AAACA]">
              Completed Sessions
            </p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-[#060911] dark:text-[#F4F7FC]">
              <AnimatedNumber value={completedCount} />{' '}
              <span className="text-xs font-normal text-[#475875] dark:text-[#9AAACA]">
                2h refund rule
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Recommended For You (only when member has booked categories before) */}
      {recommendedOffers.length > 0 && (
        <section aria-labelledby="recommended-heading" className="space-y-3">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="recommended-heading"
              className="font-display text-lg font-semibold text-[#060911] dark:text-[#F4F7FC]"
            >
              Recommended Based on Your Bookings
            </h2>
            <span className="text-xs text-[#475875] dark:text-[#9AAACA]">
              Matching your past categories
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {recommendedOffers.map((offer) => {
              const stats = getOfferStats(offer, state.sessions, now);
              return (
                <SpotlightCard
                  as="div"
                  key={`rec-${offer.id}`}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.15 }}
                  className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-4 transition-colors hover:border-[#E24E3B]/55 dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#151D31] dark:hover:border-[#FF8570]/55"
                >
                  <div>
                    <p className="text-xs text-[#475875] dark:text-[#9AAACA]">
                      {offer.category} · {offer.level} · {offer.durationMinutes} min
                    </p>
                    <h3 className="mt-1 font-display text-base font-semibold text-[#060911] dark:text-[#F4F7FC]">
                      {offer.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#394A66] dark:text-[#CFD9EA]">
                      Mentor: {offer.mentorName}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#E3E8F0] pt-3 dark:border-[#1B2D4E]">
                    <span className="font-mono-tabular text-xs font-semibold text-[#060911] dark:text-[#F4F7FC]">
                      {offer.creditCost} cr · {stats.openSlotsCount} open
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectOfferForBooking(offer)}
                      className="text-xs font-semibold text-[#C23928] hover:text-[#9E2B1E] dark:text-[#FF8C78] dark:hover:text-[#FFA999] whitespace-nowrap shrink-0"
                    >
                      View Slots →
                    </button>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Skill Marketplace Catalog */}
      <section id="marketplace-catalog" aria-labelledby="catalog-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="catalog-heading"
              className="font-display text-2xl font-bold text-[#060911] dark:text-[#F4F7FC]"
            >
              Skill Marketplace
            </h2>
            <p className="mt-1 text-sm text-[#475875] dark:text-[#9AAACA]">
              Showing{' '}
              <span className="font-mono-tabular font-semibold text-[#060911] dark:text-[#F4F7FC]">
                {filteredOffers.length}
              </span>{' '}
              of{' '}
              <span className="font-mono-tabular font-semibold text-[#060911] dark:text-[#F4F7FC]">
                {state.offers.length}
              </span>{' '}
              peer skill offers
            </p>
          </div>
          {hasActiveFilters && (
            <InteractiveButton
              type="button"
              variant="secondary"
              motionStyle={buttonStyle.motion}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={resetFilters}
              className="inline-flex h-9 items-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear Filters</span>
            </InteractiveButton>
          )}
        </div>

        {/* Interactive Category Quick-Filter Bar */}
        <div
          role="group"
          aria-label="Quick category filter"
          className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#E4E9F2] p-1 dark:bg-[#0A1324]"
        >
          {(['All', ...SKILL_CATEGORIES] as const).map((cat) => {
            const isActive = filters.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    category: cat as SkillCategory | 'All',
                  }))
                }
                aria-pressed={isActive}
                className={`relative rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-white'
                    : 'text-[#394A66] hover:text-[#060911] dark:text-[#B8C5DB] dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="marketplace-cat-pill"
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-gradient-to-r from-[#04060B] via-[#0E1E3A] to-[#C93B2A] shadow-xs dark:from-[#E24E3B] dark:to-[#BF3525]"
                  />
                )}
                <span className="relative z-10">
                  {cat === 'All' ? 'All Skills' : cat}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search, Category Filter, Level Filter, and Sort Bar */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#D5DCE8] bg-gradient-to-r from-[#FFFFFF] via-[#F5F7FC] to-[#F9ECEA] p-4 sm:grid-cols-2 lg:grid-cols-12 dark:border-[#1B2D4E] dark:bg-gradient-to-r dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171724]">
          <div className="lg:col-span-5">
            <label
              htmlFor="marketplace-search"
              className="mb-1.5 block text-xs font-medium text-[#475875] dark:text-[#9AAACA]"
            >
              Search by skill or mentor
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748E]" />
              <input
                id="marketplace-search"
                type="search"
                value={filters.search}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, search: e.target.value }))
                }
                placeholder="e.g. React, Figma, Kabir..."
                className="h-10 w-full rounded-lg border border-[#CBD4E3] bg-white pr-3 pl-9 text-sm text-[#060911] placeholder:text-[#72829D] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC] dark:placeholder:text-[#7D8FAD]"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="filter-category"
              className="mb-1.5 block text-xs font-medium text-[#475875] dark:text-[#9AAACA]"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  category: e.target.value as SkillCategory | 'All',
                }))
              }
              className="h-10 w-full rounded-lg border border-[#CBD4E3] bg-white px-3 text-sm text-[#060911] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
            >
              <option value="All">All Categories</option>
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="filter-level"
              className="mb-1.5 block text-xs font-medium text-[#475875] dark:text-[#9AAACA]"
            >
              Level
            </label>
            <select
              id="filter-level"
              value={filters.level}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  level: e.target.value as SkillLevel | 'All',
                }))
              }
              className="h-10 w-full rounded-lg border border-[#CBD4E3] bg-white px-3 text-sm text-[#060911] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
            >
              <option value="All">All Levels</option>
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="sort-offers"
              className="mb-1.5 block text-xs font-medium text-[#475875] dark:text-[#9AAACA]"
            >
              Sort by
            </label>
            <select
              id="sort-offers"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value as SortOption,
                }))
              }
              className="h-10 w-full rounded-lg border border-[#CBD4E3] bg-white px-3 text-sm text-[#060911] focus-visible:outline-2 focus-visible:outline-[#E24E3B] dark:border-[#24395F] dark:bg-[#091223] dark:text-[#F4F7FC]"
            >
              <option value="featured">Open First</option>
              <option value="cost_asc">Credits: Low to High</option>
              <option value="cost_desc">Credits: High to Low</option>
              <option value="rating_desc">Rating: Highest</option>
              <option value="slots_desc">Most Open Slots</option>
            </select>
          </div>
        </div>

        {/* Offers Grid */}
        {filteredOffers.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-10 text-center dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]"
          >
            <h3 className="font-display text-lg font-semibold text-[#060911] dark:text-[#F4F7FC]">
              No skill offers match these filters
            </h3>
            <p className="mt-1.5 text-sm text-[#475875] dark:text-[#9AAACA]">
              Try clearing your search term or widening the category and level filters.
            </p>
            <InteractiveButton
              type="button"
              variant="primary"
              motionStyle={buttonStyle.motion}
              showSheen={showSheen}
              onClick={resetFilters}
              className="mt-4 inline-flex h-10 items-center px-4 text-sm font-semibold"
            >
              Reset All Filters
            </InteractiveButton>
          </motion.div>
        ) : (
          <div
            data-testid="marketplace-grid"
            className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {filteredOffers.map((offer, index) => {
                const stats = getOfferStats(offer, state.sessions, now);
                const isOwnOffer = offer.mentorId === state.activeMemberId;

                return (
                  <SpotlightCard
                    as="article"
                    key={offer.id}
                    layout="position"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{
                      duration: 0.18,
                      delay: Math.min(index * 0.02, 0.14),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    whileHover={{ y: -3 }}
                    data-testid={`offer-card-${offer.id}`}
                    className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-5 transition-shadow duration-150 hover:border-[#E24E3B]/60 hover:shadow-md dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#181725] dark:hover:border-[#FF8570]/60"
                  >
                    <div>
                      {/* Zero-pill unboxed metadata kicker */}
                      <p className="text-xs font-medium text-[#475875] dark:text-[#9AAACA]">
                        {offer.category} · {offer.level} · {offer.durationMinutes} min
                      </p>

                      <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#060911] dark:text-[#F4F7FC]">
                        {offer.title}
                      </h3>

                      <p className="mt-1 text-xs font-medium text-[#23334D] dark:text-[#CFD9EA]">
                        Mentor: {offer.mentorName}
                        {isOwnOffer && (
                          <>
                            {' '}
                            <span className="text-[#C23928] dark:text-[#FF8C78]">
                              (Your Offer)
                            </span>
                          </>
                        )}
                      </p>

                      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#475875] dark:text-[#A9B8D4]">
                        {offer.description}
                      </p>
                    </div>

                    <div className="mt-5 space-y-4 border-t border-[#E3E8F0] pt-4 dark:border-[#1B2D4E]">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 text-[#23334D] dark:text-[#CFD9EA]">
                          <Star className="h-3.5 w-3.5 text-[#D64937] dark:text-[#FF917D]" />
                          <span className="font-mono-tabular font-semibold">
                            {stats.averageRating !== null
                              ? `${stats.averageRating.toFixed(1)} (${stats.ratingCount})`
                              : 'No ratings yet'}
                          </span>
                        </div>

                        <div className="font-mono-tabular">
                          {stats.isFullyBooked ? (
                            <span className="font-semibold text-red-700 dark:text-red-400">
                              Fully Booked
                            </span>
                          ) : (
                            <span className="font-medium text-emerald-700 dark:text-emerald-400">
                              {stats.openSlotsCount} open{' '}
                              {stats.openSlotsCount === 1 ? 'slot' : 'slots'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="font-mono-tabular">
                          <span className="text-lg font-bold text-[#060911] dark:text-[#F4F7FC]">
                            {offer.creditCost}
                          </span>{' '}
                          <span className="text-xs text-[#475875] dark:text-[#9AAACA]">
                            {offer.creditCost === 1 ? 'credit' : 'credits'}
                          </span>
                        </div>

                        {stats.isFullyBooked ? (
                          <button
                            type="button"
                            disabled
                            aria-disabled="true"
                            className="h-10 cursor-not-allowed rounded-[var(--btn-radius,8px)] border border-[#D5DCE8] bg-[#EEF2F7] px-4 text-xs font-semibold text-[#64748E] dark:border-[#1E3154] dark:bg-[#0D1A31] dark:text-[#7D8FAD] whitespace-nowrap shrink-0"
                          >
                            Fully Booked
                          </button>
                        ) : (
                          <InteractiveButton
                            type="button"
                            variant={isOwnOffer ? 'secondary' : 'primary'}
                            motionStyle={buttonStyle.motion}
                            showSheen={showSheen}
                            onClick={() => onSelectOfferForBooking(offer)}
                            className="h-10 px-4 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E24E3B] whitespace-nowrap shrink-0"
                          >
                            {isOwnOffer ? 'Your Offer' : 'Book Session'}
                          </InteractiveButton>
                        )}
                      </div>
                    </div>
                  </SpotlightCard>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Top Mentors Leaderboard */}
      <section aria-labelledby="leaderboard-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="leaderboard-heading"
            className="font-display text-lg font-semibold text-[#060911] dark:text-[#F4F7FC]"
          >
            Top Mentors by Completed Sessions
          </h2>
          <span className="text-xs text-[#475875] dark:text-[#9AAACA]">
            Credits transfer upon session completion
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D5DCE8] text-xs font-semibold text-[#475875] dark:border-[#1B2D4E] dark:text-[#9AAACA]">
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Mentor</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3 text-right">Completed</th>
                <th className="px-4 py-3 text-right">Credits Earned</th>
                <th className="px-4 py-3 text-right">Avg Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8F0] dark:divide-[#1B2D4E]">
              {leaderboard.map((row, idx) => (
                <tr
                  key={row.mentorId}
                  className="hover:bg-[#EEF2F9]/75 dark:hover:bg-[#122444]/60"
                >
                  <td className="px-4 py-3 font-mono-tabular text-xs font-semibold text-[#475875] dark:text-[#9AAACA]">
                    #{idx + 1}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#060911] dark:text-[#F4F7FC]">
                    {row.mentorName}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#394A66] dark:text-[#A9B8D4]">
                    {row.department}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[#060911] dark:text-[#F4F7FC]">
                    {row.completedSessions}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular text-emerald-700 dark:text-emerald-400">
                    +{row.creditsEarned}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular text-[#23334D] dark:text-[#CFD9EA]">
                    {row.averageRating !== null
                      ? `${row.averageRating.toFixed(1)} (${row.ratingCount})`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
