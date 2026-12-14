import { CheckCircle2, Download } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { exportLedgerToCsv, getWalletSummary } from '../engine/skillswapRules';
import type { LedgerEntryType, Member, SkillSwapState } from '../types/skillswap';
import { formatDateTime } from '../utils/formatters';
import type { ButtonStyleConfig } from '../utils/buttonCustomization';
import { AnimatedNumber } from './AnimatedNumber';
import { InteractiveButton } from './InteractiveButton';
import { SpotlightCard } from './SpotlightCard';

interface WalletViewProps {
  state: SkillSwapState;
  member: Member;
  buttonStyle: ButtonStyleConfig;
  onBrowseMarketplace: () => void;
}

export function WalletView({
  state,
  member,
  buttonStyle,
  onBrowseMarketplace,
}: WalletViewProps) {
  const showSheen = buttonStyle.finish === 'sheen';
  const [typeFilter, setTypeFilter] = useState<LedgerEntryType | 'all'>('all');

  const summary = getWalletSummary(state, member.id);
  const memberEntries = state.ledger
    .filter((entry) => entry.memberId === member.id)
    .sort((a, b) => b.timestamp - a.timestamp);

  const visibleEntries =
    typeFilter === 'all'
      ? memberEntries
      : memberEntries.filter((entry) => entry.type === typeFilter);

  const handleExportCsv = () => {
    const csvContent = exportLedgerToCsv(state, member.id);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skillswap-ledger-${member.name.toLowerCase().replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatTypeLabel = (type: LedgerEntryType) => {
    if (type === 'booking') return 'Booking';
    if (type === 'refund') return 'Refund';
    return 'Earning';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#060911] dark:text-[#F4F7FC]">
            Credit Wallet &amp; Ledger
          </h1>
          <p className="mt-1 text-sm text-[#475875] dark:text-[#9AAACA]">
            Complete time-credit accounting for{' '}
            <span className="font-semibold text-[#060911] dark:text-[#F4F7FC]">
              {member.name}
            </span>
          </p>
        </div>

        <InteractiveButton
          type="button"
          variant="secondary"
          motionStyle={buttonStyle.motion}
          onClick={handleExportCsv}
          className="inline-flex h-10 items-center gap-2 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </InteractiveButton>
      </div>

      {/* Wallet KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SpotlightCard
          as="div"
          whileHover={{ y: -2 }}
          transition={{ duration: 0.15 }}
          className="rounded-xl border border-[#1E3256] bg-gradient-to-br from-[#04060B] via-[#0B172E] to-[#241622] p-5 text-[#F4F7FC] transition-shadow hover:shadow-sm"
        >
          <p className="text-xs font-medium text-[#FFB3A5]">
            Current Balance
          </p>
          <p
            data-testid="wallet-balance"
            className="mt-1.5 font-mono-tabular text-3xl font-bold text-[#FF8C78]"
          >
            <AnimatedNumber value={summary.balance} />{' '}
            <span className="text-sm font-normal text-[#CBD5E6]">
              credits
            </span>
          </p>
        </SpotlightCard>

        <SpotlightCard
          as="div"
          whileHover={{ y: -2 }}
          transition={{ duration: 0.15 }}
          className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-5 transition-shadow hover:shadow-sm dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]"
        >
          <p className="text-xs font-medium text-[#475875] dark:text-[#9AAACA]">
            Starting Credits
          </p>
          <p className="mt-1.5 font-mono-tabular text-3xl font-bold text-[#060911] dark:text-[#F4F7FC]">
            {summary.startingCredits}{' '}
            <span className="text-sm font-normal text-[#475875] dark:text-[#9AAACA]">
              credits
            </span>
          </p>
        </SpotlightCard>

        <SpotlightCard
          as="div"
          whileHover={{ y: -2 }}
          transition={{ duration: 0.15 }}
          className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-5 transition-shadow hover:shadow-sm dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]"
        >
          <p className="text-xs font-medium text-[#475875] dark:text-[#9AAACA]">
            Earned Teaching
          </p>
          <p className="mt-1.5 font-mono-tabular text-3xl font-bold text-emerald-700 dark:text-emerald-400">
            +<AnimatedNumber value={summary.totalEarned} />{' '}
            <span className="text-sm font-normal text-[#475875] dark:text-[#9AAACA]">
              credits
            </span>
          </p>
        </SpotlightCard>

        <SpotlightCard
          as="div"
          whileHover={{ y: -2 }}
          transition={{ duration: 0.15 }}
          className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-5 transition-shadow hover:shadow-sm dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]"
        >
          <p className="text-xs font-medium text-[#475875] dark:text-[#9AAACA]">
            Spent &amp; Refunded
          </p>
          <p className="mt-1.5 font-mono-tabular text-xl font-bold text-[#060911] dark:text-[#F4F7FC]">
            -{summary.totalSpent} spent{' '}
            <span className="text-sm font-medium text-[#475875] dark:text-[#9AAACA]">
              / +{summary.totalRefunded} refunded
            </span>
          </p>
        </SpotlightCard>
      </div>

      {/* Exact Ledger Reconciliation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D5DCE8] bg-gradient-to-r from-[#FFFFFF] via-[#F4F7FC] to-[#F9ECEA] px-5 py-3.5 text-sm dark:border-[#1B2D4E] dark:bg-gradient-to-r dark:from-[#060911] dark:via-[#0B172D] dark:to-[#1B1624]">
        <div className="flex flex-wrap items-center gap-2 text-[#23334D] dark:text-[#CFD9EA]">
          <span className="font-medium">Ledger Reconciliation:</span>
          <span className="font-mono-tabular">
            {summary.startingCredits} (starting) + ({summary.netTransactions >= 0 ? `+${summary.netTransactions}` : summary.netTransactions}{' '}
            net across {summary.entryCount} entries) ={' '}
            <strong className="text-[#060911] dark:text-[#F4F7FC]">
              {summary.balance} credits
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />
          <span>{summary.isReconciled ? 'Balance Reconciled' : 'Mismatch'}</span>
        </div>
      </div>

      {/* Ledger Table */}
      <section aria-labelledby="ledger-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="ledger-heading"
            className="font-display text-lg font-semibold text-[#060911] dark:text-[#F4F7FC]"
          >
            Transaction Ledger
          </h2>

          <div
            role="group"
            aria-label="Filter transactions by type"
            className="flex items-center gap-1 rounded-lg bg-[#E4E9F2] p-1 dark:bg-[#0A1324]"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'booking', label: 'Bookings' },
                { id: 'refund', label: 'Refunds' },
                { id: 'earning', label: 'Earnings' },
              ] as const
            ).map((tab) => {
              const active = typeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`relative rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white'
                      : 'text-[#394A66] hover:text-[#060911] dark:text-[#B8C5DB] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="wallet-filter-pill"
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-md bg-gradient-to-r from-[#04060B] via-[#0E1E3A] to-[#C93B2A] shadow-xs dark:from-[#E24E3B] dark:to-[#BF3525]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {visibleEntries.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] p-10 text-center dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]"
          >
            <h3 className="font-display text-base font-semibold text-[#060911] dark:text-[#F4F7FC]">
              No {typeFilter === 'all' ? 'transactions' : `${typeFilter} entries`} yet
            </h3>
            <p className="mt-1.5 text-sm text-[#475875] dark:text-[#9AAACA]">
              Your starting balance is {summary.startingCredits} credits. Book a skill session or
              complete a teaching session to record ledger activity.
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
          </motion.div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#D5DCE8] bg-gradient-to-br from-[#FFFFFF] via-[#F6F8FC] to-[#F9ECEA] dark:border-[#1B2D4E] dark:bg-gradient-to-br dark:from-[#060911] dark:via-[#0B172D] dark:to-[#171624]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D5DCE8] text-xs font-semibold text-[#475875] dark:border-[#1B2D4E] dark:text-[#9AAACA]">
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Session ID</th>
                  <th className="px-4 py-3">Related Offer &amp; Details</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0] dark:divide-[#1B2D4E]">
                <AnimatePresence initial={false}>
                  {visibleEntries.map((entry, idx) => (
                    <motion.tr
                      key={entry.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14, delay: Math.min(idx * 0.02, 0.12) }}
                      className="transition-colors hover:bg-[#EEF2F9]/75 dark:hover:bg-[#122444]/60"
                    >
                      <td className="px-4 py-3 font-mono-tabular text-xs text-[#475875] dark:text-[#9AAACA] whitespace-nowrap">
                        {formatDateTime(entry.timestamp)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#060911] dark:text-[#F4F7FC]">
                        {formatTypeLabel(entry.type)}
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-xs font-medium text-[#23334D] dark:text-[#CFD9EA]">
                        {entry.sessionId}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#060911] dark:text-[#F4F7FC]">
                          {entry.offerTitle}
                        </p>
                        <p className="text-xs text-[#475875] dark:text-[#9AAACA]">
                          {entry.note}
                        </p>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono-tabular text-sm font-bold whitespace-nowrap ${
                          entry.amount > 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : entry.amount < 0
                              ? 'text-[#C23928] dark:text-[#FF8C78]'
                              : 'text-[#475875] dark:text-[#9AAACA]'
                        }`}
                      >
                        {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
