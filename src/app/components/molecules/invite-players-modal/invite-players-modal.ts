import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, signal } from '@angular/core';

import { ModalComponent } from '../modal/modal';
import { Button } from '../../atoms/button/button';

@Component({
  selector: 'app-invite-players-modal',
  standalone: true,
  imports: [CommonModule, ModalComponent, Button],
  templateUrl: './invite-players-modal.html',
  styleUrls: ['./invite-players-modal.scss'],
})
export class InvitePlayersModal {
  @Input() open = false;
  @Output() openChange = new EventEmitter<boolean>();

  @Input() inviteUrl: string = '';

  readonly copied = signal(false);

  get resolvedUrl(): string {
    return this.inviteUrl && this.inviteUrl.trim().length > 0
      ? this.inviteUrl.trim()
      : window.location.href;
  }

  close(): void {
    this.open = false;
    this.openChange.emit(false);
    this.copied.set(false);
  }

  onInputClick(event: MouseEvent): void {
    event.stopPropagation();

    const input = event.target as HTMLInputElement | null;
    if (input) {
      input.select();
    }
  }

  async copyLink(): Promise<void> {
    const url = this.resolvedUrl;

    try {
      await navigator.clipboard.writeText(url);
      this.copied.set(true);

      window.setTimeout(() => this.copied.set(false), 1200);
    } catch {
      const el = document.createElement('textarea');
      el.value = url;
      el.style.position = 'fixed';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);

      this.copied.set(true);
      window.setTimeout(() => this.copied.set(false), 1200);
    }
  }
}
