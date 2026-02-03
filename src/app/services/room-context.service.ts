import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class RoomContextService {
  private readonly KEY = 'poker:currentRoomId';

  setCurrentRoomId(roomId: string): void {
    sessionStorage.setItem(this.KEY, roomId);
  }

  getCurrentRoomId(): string | null {
    return sessionStorage.getItem(this.KEY);
  }

  clear(): void {
    sessionStorage.removeItem(this.KEY);
  }
}
