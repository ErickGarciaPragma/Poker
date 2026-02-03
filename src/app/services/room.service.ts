import { Injectable } from '@angular/core';
import { RoomStorageService, Room, RoomMember } from './room-storage.service';
import { RoomContextService } from './room-context.service';
import { UserSessionService, UserSession } from './user-session.service';

export type JoinRoomResult =
  | { ok: true; room: Room; user: UserSession | null; joined: boolean }
  | { ok: false; reason: 'ROOM_NOT_FOUND' | 'ROOM_EXPIRED' };

@Injectable({ providedIn: 'root' })
export class RoomService {
  constructor(
    private readonly roomStorage: RoomStorageService,
    private readonly roomContext: RoomContextService,
    private readonly userSession: UserSessionService,
  ) {}

  enterRoom(roomId: string): JoinRoomResult {
    this.roomContext.setCurrentRoomId(roomId);

    const room = this.roomStorage.getRoom(roomId);
    if (!room) return { ok: false, reason: 'ROOM_NOT_FOUND' };
    if (room.status === 'expired') return { ok: false, reason: 'ROOM_EXPIRED' };

    const user = this.userSession.getUser();

    if (!user) return { ok: true, room, user: null, joined: false };
    if (user.roomId !== roomId) return { ok: true, room, user: null, joined: false };

    const nextRoom = this.upsertMember(room, user);
    this.roomStorage.save(nextRoom);

    return { ok: true, room: nextRoom, user, joined: true };
  }

  joinWithCurrentUser(): Room | null {
    const user = this.userSession.getUser();
    if (!user) return null;

    const room = this.roomStorage.getRoom(user.roomId);
    if (!room || room.status === 'expired') return null;

    const next = this.upsertMember(room, user);
    this.roomStorage.save(next);
    return next;
  }

  revealCards(): Room | null {
    const user = this.userSession.getUser();
    if (!user) return null;
    if (user.role !== 'Admin') return null;

    const room = this.roomStorage.getRoom(user.roomId);
    if (!room || room.status === 'expired') return null;

    if (room.voting.isRevealed) return room;

    const next: Room = {
      ...room,
      voting: {
        isRevealed: true,
        revealedAt: Date.now(),
      },
    };

    this.roomStorage.save(next);
    return next;
  }

  resetVotingRound(): Room | null {
    const user = this.userSession.getUser();
    if (!user) return null;
    if (user.role !== 'Admin') return null;

    const room = this.roomStorage.getRoom(user.roomId);
    if (!room || room.status === 'expired') return null;

    const nextMembers: Record<string, RoomMember> = {};
    const now = Date.now();

    for (const [id, m] of Object.entries(room.members)) {
      nextMembers[id] = {
        ...m,
        selection: null,
        lastSeenAt: now,
      };
    }

    const next: Room = {
      ...room,
      members: nextMembers,
      voting: {
        isRevealed: false,
        revealedAt: null,
      },
    };

    this.roomStorage.save(next);
    return next;
  }

  setSelectionForCurrentUser(selection: string | null): Room | null {
    const user = this.userSession.getUser();
    if (!user) return null;

    const room = this.roomStorage.getRoom(user.roomId);
    if (!room || room.status === 'expired') return null;

    if (room.voting.isRevealed) return room;

    const existing = room.members[user.id];
    if (!existing) {
      const joined = this.upsertMember(room, user);
      const withSelection = this.setMemberSelection(joined, user.id, selection);
      this.roomStorage.save(withSelection);
      return withSelection;
    }

    const next = this.setMemberSelection(room, user.id, selection);
    this.roomStorage.save(next);
    return next;
  }

  clearSelectionForCurrentUser(): Room | null {
    return this.setSelectionForCurrentUser(null);
  }

  private upsertMember(room: Room, user: UserSession): Room {
    const now = Date.now();
    const existing = room.members[user.id];

    const member: RoomMember = existing
      ? {
          ...existing,
          name: user.name,
          role: user.role,
          mode: user.mode,
          status: 'active',
          lastSeenAt: now,
        }
      : {
          sessionId: user.id,
          name: user.name,
          role: user.role,
          mode: user.mode,
          status: 'active',
          joinedAt: now,
          lastSeenAt: now,
        };

    return {
      ...room,
      members: {
        ...room.members,
        [user.id]: member,
      },
    };
  }

  private setMemberSelection(room: Room, sessionId: string, selection: string | null): Room {
    const member = room.members[sessionId];
    if (!member) return room;

    const current = member.selection ?? null;
    if (current === selection) return room;

    return {
      ...room,
      members: {
        ...room.members,
        [sessionId]: {
          ...member,
          selection,
          lastSeenAt: Date.now(),
        },
      },
    };
  }
}
