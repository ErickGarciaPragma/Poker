import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-button',
  imports: [],
  templateUrl: './button.html',
  styleUrls: ['./button.scss'],
  standalone: true,
})
export class Button {
  @Input() label = 'Button';
  @Input() type = 'button';
  @Input() disabled = false;

  @Output() readonly clicked = new EventEmitter<void>();

  handleClick() {
    if (this.disabled) return;
    this.clicked.emit();
  }
}
