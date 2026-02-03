import { Injectable } from '@angular/core';
import { BehaviorSubject, combineLatest, distinctUntilChanged, map, Subscription } from 'rxjs';

import { Room, RoomMember } from './room-storage.service';
import { RoomService } from './room.service';
import { UserSession, UserSessionService } from './user-session.service';
import { RoomRealtimeService } from './room-realtime.service';
import { SeatVM } from '../types/room.types';

export type RoomStatus = 'idle' | 'loading' | 'ready' | 'error';
export type RoomError = 'ROOM_NOT_FOUND' | 'ROOM_EXPIRED' | null;

export type VoteCountVM = {
  value: string;
  count: number;
};

@Injectable({ providedIn: 'root' })
export class RoomStore {
  private readonly roomSubject = new BehaviorSubject<Room | null>(null);
  private readonly statusSubject = new BehaviorSubject<RoomStatus>('idle');
  private readonly errorSubject = new BehaviorSubject<RoomError>(null);
  private readonly currentUserSubject = new BehaviorSubject<UserSession | null>(null);

  private roomId: string | null = null;
  private realtimeSub: Subscription | null = null;

  room$ = this.roomSubject.asObservable();
  status$ = this.statusSubject.asObservable();
  error$ = this.errorSubject.asObservable();
  currentUser$ = this.currentUserSubject.asObservable();

  readonly isAdmin$ = this.currentUser$.pipe(
    map((u) => (u?.role ?? '') === 'Admin'),
    distinctUntilChanged(),
  );

  readonly isRevealed$ = this.room$.pipe(
    map((r) => !!r?.voting?.isRevealed),
    distinctUntilChanged(),
  );

  seats$ = combineLatest([this.room$, this.currentUser$]).pipe(
    map(([room, currentUser]) => ({
      key: `${room?.updatedAt ?? 0}:${currentUser?.id ?? 'anon'}`,
      seats: this.computeSeats(room, currentUser),
    })),
    distinctUntilChanged((a, b) => a.key === b.key),
    map((x) => x.seats),
  );

  readonly activeMembers$ = this.room$.pipe(
    map((room) => {
      if (!room) return [];
      return Object.values(room.members)
        .filter((m) => m.status === 'active')
        .sort((a, b) => a.joinedAt - b.joinedAt);
    }),
    distinctUntilChanged((a, b) => this.sameMembersRef(a, b)),
  );

  readonly playableSelections$ = this.activeMembers$.pipe(
    map((members) => {
      const playable = members.filter((m) => m.mode === 'Jugador');
      return playable
        .map((m) => m.selection ?? null)
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    }),
    distinctUntilChanged((a, b) => this.sameStringArray(a, b)),
  );

  readonly voteCounts$ = this.playableSelections$.pipe(
    map((selections) => {
      const counts = new Map<string, number>();

      for (const value of selections) {
        counts.set(value, (counts.get(value) ?? 0) + 1);
      }

      const sortKey = (v: string) => {
        const n = Number(v);
        if (!Number.isNaN(n) && Number.isFinite(n)) return n;
        if (v === '?') return 9998;
        if (v === '☕') return 9999;
        return 10000;
      };

      return Array.from(counts.entries())
        .sort((a, b) => sortKey(a[0]) - sortKey(b[0]))
        .map(([value, count]) => ({ value, count }) satisfies VoteCountVM);
    }),
    distinctUntilChanged((a, b) => this.sameVoteCounts(a, b)),
  );

  readonly average$ = this.playableSelections$.pipe(
    map((selections) => {
      const numeric = selections
        .map((v) => this.toNumberOrNull(v))
        .filter((n): n is number => typeof n === 'number');

      if (numeric.length === 0) return null;

      const sum = numeric.reduce((acc, n) => acc + n, 0);
      const avg = sum / numeric.length;

      return Math.round(avg * 10) / 10;
    }),
    distinctUntilChanged(),
  );

  readonly hasVotes$ = this.playableSelections$.pipe(
    map((selections) => selections.length > 0),
    distinctUntilChanged(),
  );

  constructor(
    private readonly roomService: RoomService,
    private readonly userSession: UserSessionService,
    private readonly realtime: RoomRealtimeService,
  ) {}

  enterRoom(roomId: string): void {
    this.cleanupSubscriptions();

    this.roomId = roomId;
    this.statusSubject.next('loading');
    this.errorSubject.next(null);

    this.currentUserSubject.next(this.userSession.getUser());

    const result = this.roomService.enterRoom(roomId);

    if (!result.ok) {
      this.roomSubject.next(null);
      this.statusSubject.next('error');
      this.errorSubject.next(result.reason);
      return;
    }

    this.roomSubject.next(result.room);
    this.statusSubject.next('ready');

    this.realtimeSub = this.realtime.watchRoom(roomId).subscribe((ev) => {
      if (ev.type === 'ROOM_UPDATED') {
        this.roomSubject.next(ev.room);
        this.statusSubject.next('ready');
        this.errorSubject.next(null);
      } else {
        this.roomSubject.next(null);
        this.statusSubject.next('error');
        this.errorSubject.next('ROOM_NOT_FOUND');
      }
    });

    this.realtime.startHeartbeat(roomId, { everyMs: 4000 });
  }

  refreshCurrentUserAndJoin(): void {
    const user = this.userSession.getUser();
    this.currentUserSubject.next(user);

    if (!this.roomId || !user) return;
    if (user.roomId !== this.roomId) return;

    const updated = this.roomService.joinWithCurrentUser();
    if (updated) this.roomSubject.next(updated);
  }

  leaveRoom(): void {
    this.cleanupSubscriptions();
    this.roomSubject.next(null);
    this.statusSubject.next('idle');
    this.errorSubject.next(null);
    this.currentUserSubject.next(this.userSession.getUser());
    this.roomId = null;
  }

  private cleanupSubscriptions(): void {
    if (this.realtimeSub) {
      this.realtimeSub.unsubscribe();
      this.realtimeSub = null;
    }
    this.realtime.stopHeartbeat();
  }

  private computeSeats(room: Room | null, currentUser: UserSession | null): SeatVM[] {
    const seats = Array.from({ length: 8 }, (_, i) => this.makeEmptySeat(i));
    if (!room) return seats;

    const members = Object.values(room.members)
      .filter((m) => m.status === 'active')
      .sort((a, b) => a.joinedAt - b.joinedAt);

    const me = currentUser ? (members.find((m) => m.sessionId === currentUser.id) ?? null) : null;
    const others = currentUser ? members.filter((m) => m.sessionId !== currentUser.id) : members;

    if (me) {
      seats[6] = {
        seatIndex: 6,
        member: me,
        isCurrentUser: true,
        label: me.name,
        initials: this.initials(me.name),
        selection: me.selection ?? null,
      };
    }

    const fillOrder = [0, 1, 2, 3, 4, 5, 7];
    for (let i = 0; i < Math.min(fillOrder.length, others.length); i++) {
      const seatIndex = fillOrder[i];
      const member = others[i];

      seats[seatIndex] = {
        seatIndex,
        member,
        isCurrentUser: false,
        label: member.name,
        initials: this.initials(member.name),
        selection: member.selection ?? null,
      };
    }

    return seats;
  }

  private makeEmptySeat(seatIndex: number): SeatVM {
    return {
      seatIndex,
      member: null,
      isCurrentUser: false,
      label: '—',
      initials: '—',
      selection: null,
    };
  }

  private initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? '';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase() || 'P';
  }

  selectCard(value: string): void {
    if (!this.roomId) return;

    const updated = this.roomService.setSelectionForCurrentUser(value);
    if (updated) this.roomSubject.next(updated);
  }

  clearSelection(): void {
    if (!this.roomId) return;

    const updated = this.roomService.clearSelectionForCurrentUser();
    if (updated) this.roomSubject.next(updated);
  }

  revealCards(): void {
    const updated = this.roomService.revealCards();
    if (updated) this.roomSubject.next(updated);
  }

  resetVotingRound(): void {
    const updated = this.roomService.resetVotingRound();
    if (updated) this.roomSubject.next(updated);
  }

  private toNumberOrNull(value: string): number | null {
    const trimmed = value.trim();
    if (trimmed === '?' || trimmed === '☕') return null;

    const n = Number(trimmed);
    if (Number.isNaN(n) || !Number.isFinite(n)) return null;
    return n;
  }

  private sameStringArray(a: string[], b: string[]): boolean {
    if (a === b) return true;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  private sameVoteCounts(a: VoteCountVM[], b: VoteCountVM[]): boolean {
    if (a === b) return true;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i].value !== b[i].value) return false;
      if (a[i].count !== b[i].count) return false;
    }
    return true;
  }

  private sameMembersRef(a: RoomMember[], b: RoomMember[]): boolean {
    if (a === b) return true;
    if (a.length !== b.length) return false;

    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      const y = b[i];

      if (x.sessionId !== y.sessionId) return false;
      if (x.status !== y.status) return false;
      if (x.joinedAt !== y.joinedAt) return false;
      if ((x.selection ?? null) !== (y.selection ?? null)) return false;
      if (x.mode !== y.mode) return false;
      if (x.role !== y.role) return false;
    }

    return true;
  }
}
