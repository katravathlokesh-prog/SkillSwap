import { Moon, RotateCcw, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { MAX_ACTIVE_BOOKINGS } from '../engine/skillswapRules';
import type { Member } from '../types/skillswap';
import type { ButtonStyleConfig } from '../utils/buttonCustomization';
import { AnimatedNumber } from './AnimatedNumber';
import { InteractiveButton } from './InteractiveButton';

interface UtilityBarProps {
  member: Member;
  balance: number;
  activeBookingsCount: number;
  isDark: boolean;
  buttonStyle: ButtonStyleConfig;
  onToggleTheme: () => void;
  onResetDemo: () => void;
}

export function UtilityBar({
  member,
  balance,
  activeBookingsCount,
  isDark,
  buttonStyle,
  onToggleTheme,
  onResetDemo,
}: UtilityBarProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const showSheen = buttonStyle.finish === 'sheen';

  return (
    <div className="border-b border-[#D5DCE8] bg-gradient-to-r from-[#EFF3FA] via-[#FFFFFF] to-[#F8ECEA] dark:border-[#182844] dark:bg-gradient-to-r dark:from-[#030408] dark:via-[#070F1F] dark:to-[#120F1B]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#475875] dark:text-[#B8C5DB]">
          <span className="font-semibold text-[#060911] dark:text-[#F4F7FC]">
            {member.name}
          </span>
          <span aria-hidden="true" className="text-[#94A3B8] dark:text-[#546A90]">
            ·
          </span>
          <span>{member.department}</span>
          <span aria-hidden="true" className="text-[#94A3B8] dark:text-[#546A90]">
            ·
          </span>
          <AnimatedNumber
            value={balance}
            suffix=" credits"
            showDelta
            className="font-mono-tabular font-semibold text-[#C23928] dark:text-[#FF8C78]"
          />
          <span aria-hidden="true" className="text-[#94A3B8] dark:text-[#546A90]">
            ·
          </span>
          <span className="font-mono-tabular">
            Active bookings: {activeBookingsCount}/{MAX_ACTIVE_BOOKINGS}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <InteractiveButton
            type="button"
            variant="secondary"
            motionStyle={buttonStyle.motion}
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium whitespace-nowrap shrink-0"
          >
            <motion.span
              key={isDark ? 'sun' : 'moon'}
              initial={{ rotate: -45, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </motion.span>
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </InteractiveButton>

          <AnimatePresence mode="wait" initial={false}>
            {confirmReset ? (
              <motion.div
                key="confirm-reset"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-1.5"
              >
                <span className="text-xs font-medium text-amber-800 dark:text-amber-300">
                  Reset all data?
                </span>
                <InteractiveButton
                  type="button"
                  variant="primary"
                  motionStyle={buttonStyle.motion}
                  showSheen={showSheen}
                  onClick={() => {
                    onResetDemo();
                    setConfirmReset(false);
                  }}
                  className="h-8 px-2.5 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Confirm Reset
                </InteractiveButton>
                <InteractiveButton
                  type="button"
                  variant="secondary"
                  motionStyle={buttonStyle.motion}
                  onClick={() => setConfirmReset(false)}
                  className="h-8 px-2 text-xs font-medium whitespace-nowrap shrink-0"
                >
                  Cancel
                </InteractiveButton>
              </motion.div>
            ) : (
              <motion.div
                key="trigger-reset"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <InteractiveButton
                  type="button"
                  variant="secondary"
                  motionStyle={buttonStyle.motion}
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Demo</span>
                </InteractiveButton>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
