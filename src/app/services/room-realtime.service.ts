import { Injectable, NgZone } from '@angular/core';
import { Observable, Subject, merge, of, interval, fromEvent } from 'rxjs';
import { filter, map, startWith, switchMap, takeUntil } from 'rxjs/operators';
import { RoomStorageService, Room } from './room-storage.service';
import { UserSessionService } from './user-session.service';

type RoomRealtimeEvent = { type: 'ROOM_UPDATED'; room: Room } | { type: 'ROOM_DELETED' };

@Injectable({ providedIn: 'root' })
export class RoomRealtimeService {
  private readonly stopWatch$ = new Subject<void>();
  private readonly stopHeartbeat$ = new Subject<void>();

  constructor(
    private readonly zone: NgZone,
    private readonly roomStorage: RoomStorageService,
    private readonly userSession: UserSessionService,
  ) {}

  watchRoom(roomId: string): Observable<RoomRealtimeEvent> {
    const key = this.roomStorage.getStorageKey(roomId);

    const storage$ = this.zoneOutsideAngular(() =>
      fromEvent<StorageEvent>(window, 'storage').pipe(
        filter((ev) => ev.storageArea === localStorage),
        filter((ev) => ev.key === key),
        map((ev) => {
          if (ev.newValue == null) return { type: 'ROOM_DELETED' as const };

          try {
            const room = JSON.parse(ev.newValue) as Room;
            return { type: 'ROOM_UPDATED' as const, room };
          } catch {
            return { type: 'ROOM_DELETED' as const };
          }
        }),
      ),
    );

    const initial$ = of(null).pipe(
      map(() => this.roomStorage.getRoom(roomId)),
      map((room) => {
        if (!room) return { type: 'ROOM_DELETED' as const };
        return { type: 'ROOM_UPDATED' as const, room };
      }),
    );

    return merge(initial$, storage$).pipe(takeUntil(this.stopWatch$));
  }

  startHeartbeat(roomId: string, opts?: { everyMs?: number }): void {
    const everyMs = opts?.everyMs ?? 4000;

    this.stopHeartbeat();

    interval(everyMs)
      .pipe(
        startWith(0),
        takeUntil(this.stopHeartbeat$),
        switchMap(() => of(this.userSession.getUser())),
        filter((user): user is NonNullable<typeof user> => !!user),
        filter((user) => user.roomId === roomId),
        map((user) => {
          const room = this.roomStorage.getRoom(roomId);
          if (!room || room.status === 'expired') return null;

          const member = room.members[user.id];
          if (!member) return null;

          const now = Date.now();
          const next: Room = {
            ...room,
            members: {
              ...room.members,
              [user.id]: { ...member, lastSeenAt: now, status: 'active' },
            },
          };

          this.roomStorage.save(next);
          return null;
        }),
      )
      .subscribe();
  }

  stopHeartbeat(): void {
    this.stopHeartbeat$.next();
  }

  stopWatch(): void {
    this.stopWatch$.next();
  }

  private zoneOutsideAngular<T>(factory: () => Observable<T>): Observable<T> {
    const subject = new Subject<T>();
    this.zone.runOutsideAngular(() => {
      const sub = factory().subscribe({
        next: (v) => this.zone.run(() => subject.next(v)),
        error: (e) => this.zone.run(() => subject.error(e)),
        complete: () => this.zone.run(() => subject.complete()),
      });

      subject.subscribe({ complete: () => sub.unsubscribe() });
    });
    return subject.asObservable();
  }
}
