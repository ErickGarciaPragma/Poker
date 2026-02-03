import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, takeUntil } from 'rxjs';
import { AsyncPipe, NgFor } from '@angular/common';

import { Room } from '../../services/room-storage.service';
import { RoomStore, VoteCountVM } from '../../services/room.store';
import { SeatVM } from '../../types/room.types';
import { CardRow } from '../../components/molecules/card-row/card-row';
import { Button } from '../../components/atoms/button/button';
import { Card } from '../../components/atoms/card/card';

@Component({
  selector: 'app-room',
  templateUrl: './room.html',
  styleUrls: ['./room.scss'],
  imports: [AsyncPipe, NgFor, CardRow, Button, Card],
})
export class RoomPage implements OnInit, OnDestroy {
  readonly room$: Observable<Room | null>;
  readonly seats$: Observable<SeatVM[]>;
  readonly error$: Observable<'ROOM_NOT_FOUND' | 'ROOM_EXPIRED' | null>;

  readonly voteCounts$: Observable<VoteCountVM[]>;
  readonly average$: Observable<number | null>;
  readonly isAdmin$: Observable<boolean>;
  readonly isRevealed$: Observable<boolean>;

  pickedCard: string | number | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    public readonly roomStore: RoomStore,
  ) {
    this.room$ = this.roomStore.room$;
    this.seats$ = this.roomStore.seats$;
    this.error$ = this.roomStore.error$;

    this.voteCounts$ = this.roomStore.voteCounts$;
    this.average$ = this.roomStore.average$;

    this.isAdmin$ = this.roomStore.isAdmin$;
    this.isRevealed$ = this.roomStore.isRevealed$;
  }

  ngOnInit(): void {
    const roomId = this.route.snapshot.paramMap.get('id');
    if (!roomId) {
      this.router.navigate(['/']);
      return;
    }

    this.roomStore.enterRoom(roomId);

    this.roomStore.seats$.pipe(takeUntil(this.destroy$)).subscribe((seats) => {
      const me = seats?.[6];
      const selection = me?.selection ?? null;
      this.pickedCard = this.castCardValue(selection);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onPickedCardChange(value: string | number | null): void {
    this.pickedCard = value;

    if (value === null) {
      this.roomStore.clearSelection();
      return;
    }

    this.roomStore.selectCard(String(value));
  }

  renderCard(selection: string | null, isRevealed: boolean): string {
    if (!selection) return '';
    return isRevealed ? selection : '🂠';
  }

  private castCardValue(selection: string | null): string | number | null {
    if (selection === null) return null;

    const asNumber = Number(selection);
    const isNumeric = selection.trim() !== '' && !Number.isNaN(asNumber);

    return isNumeric ? asNumber : selection;
  }

  formatAvg(value: number | null): string {
    if (value === null) return '—';
    return String(value).replace('.', ',');
  }
}
