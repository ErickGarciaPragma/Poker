import { Injectable } from '@angular/core';

export type UserRole = 'Admin' | 'User';
export type UserMode = 'Jugador' | 'Espectador';

export type RoomMember = {
  sessionId: string;
  name: string;
  role: 'Admin' | 'User';
  mode: 'Jugador' | 'Espectador';
  status: 'active' | 'inactive';
  joinedAt: number;
  lastSeenAt: number;
  selection?: string | null;
};

export type Seat = { seatIndex: number; sessionId: string };

export type TableState = {
  maxSeats: number;
  seats: Seat[];
  pot: number;
  board: string[];
};

export type VotingState = {
  isRevealed: boolean;
  revealedAt: number | null;
};

export type Room = {
  id: string;
  name: string;

  createdAt: number;
  updatedAt: number;
  expiresAt: number;
  status: 'active' | 'expired';

  version: 1;

  members: Record<string, RoomMember>;
  table: TableState;

  voting: VotingState;
};

@Injectable({ providedIn: 'root' })
export class RoomStorageService {
  private readonly STORAGE_PREFIX = 'poker:room:';
  private readonly TWO_HOURS_MS = 2 * 60 * 60 * 1000;

  createRoom(name: string, opts?: { maxSeats?: number }): Room {
    const now = Date.now();

    const room: Room = {
      id: this.generateId(24),
      name: name.trim(),

      createdAt: now,
      updatedAt: now,
      expiresAt: now + this.TWO_HOURS_MS,
      status: 'active',

      version: 1,

      members: {},
      table: {
        maxSeats: opts?.maxSeats ?? 6,
        seats: [],
        pot: 0,
        board: [],
      },

      voting: {
        isRevealed: false,
        revealedAt: null,
      },
    };

    this.save(room);
    return room;
  }

  getRoom(id: string): Room | null {
    const raw = localStorage.getItem(this.key(id));
    if (!raw) return null;

    let room: Room;
    try {
      room = JSON.parse(raw) as Room;
    } catch {
      return null;
    }

    if (!(room as any).voting) {
      room = {
        ...room,
        voting: { isRevealed: false, revealedAt: null },
      };
      this.save(room);
    }

    const now = Date.now();
    if (now >= room.expiresAt && room.status !== 'expired') {
      const expired: Room = { ...room, status: 'expired', updatedAt: now };
      this.save(expired);
      return expired;
    }

    return room;
  }

  save(room: Room): void {
    const next: Room = { ...room, updatedAt: Date.now() };
    localStorage.setItem(this.key(room.id), JSON.stringify(next));
  }

  clearRoom(id: string): void {
    localStorage.removeItem(this.key(id));
  }

  private key(id: string): string {
    return `${this.STORAGE_PREFIX}${id}`;
  }

  private generateId(length: number): string {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);

    let out = '';
    for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
    return out;
  }

  getStorageKey(roomId: string): string {
    return `poker:room:${roomId}`;
  }
}
