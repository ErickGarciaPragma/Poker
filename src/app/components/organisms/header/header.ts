import { Component, Input, signal } from '@angular/core';
import { Logo } from '../../atoms/logo/logo';
import { Button } from '../../atoms/button/button';
import { InvitePlayersModal } from '../../molecules/invite-players-modal/invite-players-modal';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [Logo, Button, InvitePlayersModal],
  templateUrl: './header.html',
  styleUrls: ['./header.scss'],
})
export class Header {
  @Input({ required: true }) title!: string;
  @Input({ required: true }) showInviteButton: boolean = false;

  openModal = signal(false);

  clickInvite(): void {
    this.openModal.set(true);
  }

  inviteUrl = window.location.href;
}
