import { Injectable } from '@angular/core';
import { RoomContextService } from './room-context.service';

export type UserRole = 'Admin' | 'User';
export type UserMode = 'Jugador' | 'Espectador';

export type UserSession = {
  id: string;
  name: string;
  mode: UserMode;
  role: UserRole;
  roomId: string;
  createdAt: number;
};

@Injectable({ providedIn: 'root' })
export class UserSessionService {
  private readonly STORAGE_KEY = 'poker:userSession';

  constructor(private readonly roomContext: RoomContextService) {}

  createUser(payload: {
    name: string;
    mode: UserMode;
    role: UserRole;
    roomId: string;
  }): UserSession {
    const user: UserSession = {
      id: this.generateId(12),
      name: payload.name.trim(),
      mode: payload.mode,
      role: payload.role,
      roomId: payload.roomId,
      createdAt: Date.now(),
    };

    sessionStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));
    return user;
  }

  getUser(): UserSession | null {
    const raw = sessionStorage.getItem(this.STORAGE_KEY);
    if (!raw) return null;

    try {
      return JSON.parse(raw) as UserSession;
    } catch {
      return null;
    }
  }

  clear(): void {
    sessionStorage.removeItem(this.STORAGE_KEY);
  }

  private generateId(length: number): string {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);

    let out = '';
    for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
    return out;
  }
}
