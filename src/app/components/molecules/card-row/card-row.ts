import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Card } from '../../atoms/card/card';

@Component({
  selector: 'app-card-row',
  standalone: true,
  imports: [Card],
  templateUrl: './card-row.html',
  styleUrls: ['./card-row.scss'],
})
export class CardRow {
  @Input() title = 'Elige una carta 👇';
  @Input({ required: true }) cards!: Array<string | number>;
  @Input() selectedValue: string | number | null = null;
  @Input() disabled = false;
  @Output() selectedValueChange = new EventEmitter<string | number | null>();

  onPick(value: string | number): void {
    if (this.disabled) return;
    this.selectedValueChange.emit(value);
  }

  isSelected(value: string | number): boolean {
    return this.selectedValue === value;
  }

  trackCard = (index: number, value: string | number) => `${typeof value}:${value}:${index}`;

  clear(): void {
    if (this.disabled) return;
    this.selectedValueChange.emit(null);
  }
}
