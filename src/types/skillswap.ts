export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Languages'
  | 'Music'
  | 'Academics'
  | 'Writing & Career';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'booking' | 'refund' | 'earning';

export type SortOption =
  | 'featured'
  | 'cost_asc'
  | 'cost_desc'
  | 'rating_desc'
  | 'slots_desc';

export interface Member {
  id: string;
  name: string;
  department: string;
  startingCredits: number;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: number;
  endTime: number;
  isBooked: boolean;
  bookingId: string | null;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  mentorName: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
  slots: TimeSlot[];
  createdAt: number;
}

export interface BookingSession {
  id: string;
  offerId: string;
  offerTitle: string;
  category: SkillCategory;
  mentorId: string;
  mentorName: string;
  learnerId: string;
  learnerName: string;
  slotId: string;
  startTime: number;
  endTime: number;
  durationMinutes: 30 | 60;
  creditsPaid: number;
  refundAmount: number | null;
  status: SessionStatus;
  rating: number | null;
  reviewComment: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number;
  timestamp: number;
  sessionId: string;
  offerTitle: string;
  note: string;
}

export interface SkillSwapState {
  members: Member[];
  offers: SkillOffer[];
  sessions: BookingSession[];
  ledger: LedgerEntry[];
  activeMemberId: string;
  rollNumber: string;
  nextBookingSeq: number;
}

export interface OfferStats {
  openSlotsCount: number;
  totalSlotsCount: number;
  averageRating: number | null;
  ratingCount: number;
  isFullyBooked: boolean;
}

export interface MarketplaceFilters {
  search: string;
  category: SkillCategory | 'All';
  level: SkillLevel | 'All';
  sort: SortOption;
}

export interface WalletSummary {
  startingCredits: number;
  netTransactions: number;
  balance: number;
  totalSpent: number;
  totalRefunded: number;
  totalEarned: number;
  entryCount: number;
  isReconciled: boolean;
}
