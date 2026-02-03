import { RoomMember } from '../services/room-storage.service';

export type SeatVM = {
  seatIndex: number;
  member: RoomMember | null;
  isCurrentUser: boolean;
  label: string;
  initials: string;
  selection?: string | null;
};

export type CardValue = number | '?' | '☕';

export type VotingState = {
  isRevealed: boolean;
  votesByUserId: Record<string, CardValue>;
  revealedAt: number | null;
};
