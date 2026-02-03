import { Component, EventEmitter, Input, Output } from '@angular/core';

export type CardState = 'selected' | 'unselected';

@Component({
  selector: 'app-card',
  standalone: true,
  templateUrl: './card.html',
  styleUrls: ['./card.scss'],
})
export class Card {
  @Input({ required: true }) value!: string | number;
  @Input() state: CardState = 'unselected';
  @Input() disabled = false;

  @Output() cardClick = new EventEmitter<void>();

  onClick(): void {
    if (this.disabled) return;
    this.cardClick.emit();
  }
}
