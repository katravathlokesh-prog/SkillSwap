import { motion } from 'motion/react';
import type { Member } from '../types/skillswap';

export type ActiveTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

interface TopNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  members: Member[];
  activeMemberId: string;
  onChangeMember: (memberId: string) => void;
  getBalance: (memberId: string) => number;
  rollNumber: string;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'sessions', label: 'My Sessions' },
  { id: 'mentor', label: 'Mentor Desk' },
];

export function TopNav({
  activeTab,
  onSelectTab,
  members,
  activeMemberId,
  onChangeMember,
  getBalance,
  rollNumber,
}: TopNavProps) {
  return (
    <header className="border-b border-[#182844] bg-gradient-to-r from-[#020306] via-[#060E1F] to-[#11213E] text-[#F8FAFC]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Top-left Brand Wordmark + Static Roll Number */}
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2.5 shrink-0">
          <motion.button
            type="button"
            whileHover={{ opacity: 0.85 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelectTab('marketplace')}
            className="text-left font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8570]"
          >
            SkillSwap
          </motion.button>
          <span
            aria-hidden="true"
            className="hidden sm:inline text-[#5C749E]"
          >
            ·
          </span>
          <span
            data-testid="static-roll-number"
            className="font-mono-tabular text-xs font-semibold text-[#FFB3A5] whitespace-nowrap shrink-0"
          >
            Roll No: {rollNumber}
          </span>
        </div>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8570] ${
                  isActive
                    ? 'text-white'
                    : 'text-[#B8C7E0] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="topnav-active-indicator"
                    transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-gradient-to-r from-[#FF8570] to-[#DF4A38]"
                  />
                )}
              </motion.button>
            );
          })}
        </nav>

        {/* Zone 3: Member Switcher */}
        <div className="flex items-center shrink-0">
          <label htmlFor="member-switcher" className="sr-only">
            Switch demo member
          </label>
          <select
            id="member-switcher"
            aria-label="Switch demo member"
            value={activeMemberId}
            onChange={(e) => onChangeMember(e.target.value)}
            className="h-10 max-w-[230px] rounded-lg border border-[#2C4570] bg-[#0B172D] px-3 text-sm font-medium text-white transition-colors hover:border-[#FF7D66]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8570]"
          >
            {members.map((member) => (
              <option key={member.id} value={member.id} className="bg-[#070E1C] text-white">
                {member.name} ({getBalance(member.id)} cr)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Navigation Strip (non-sticky so sticky cap is 0%) */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-[#1D3154] px-3 py-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[40px] flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-white'
                  : 'text-[#B8C7E0] hover:bg-[#132645] hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-md bg-gradient-to-r from-[#E24E3B] to-[#BF3525]"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
