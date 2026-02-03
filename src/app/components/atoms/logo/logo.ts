import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-logo',
  standalone: true,
  imports: [],
  templateUrl: './logo.html',
  styleUrl: './logo.scss',
})
export class Logo {
  @Input() src = 'assets/icons/ficha-de-poker.svg';
  @Input() alt = 'Logo';
}
