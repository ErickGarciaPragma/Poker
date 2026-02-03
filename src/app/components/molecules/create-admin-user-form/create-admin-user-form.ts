import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ReactiveFormsModule, Validators, FormControl, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';

import { ModalComponent } from '../modal/modal';
import { InputComponent } from '../../atoms/input/input';
import { Button } from '../../atoms/button/button';
import { RadioButton } from '../../atoms/radio-button/radio-button';
import { UserSessionService } from '../../../services/user-session.service';
import { RoomService } from '../../../services/room.service';
import { RoomStore } from '../../../services/room.store';

@Component({
  selector: 'app-create-admin-user-form',
  imports: [ModalComponent, InputComponent, Button, RadioButton, ReactiveFormsModule],
  templateUrl: './create-admin-user-form.html',
  styleUrl: './create-admin-user-form.scss',
})
export class CreateAdminUserForm {
  @Input() isCreateAdminOpen: boolean = false;
  @Output() isCreateAdminOpenChange = new EventEmitter<boolean>();

  @Input({ required: true }) roomId!: string;

  constructor(
    private readonly router: Router,
    private readonly userSession: UserSessionService,
    private readonly roomStore: RoomStore,
  ) {}

  form = new FormGroup({
    adminName: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(20),
        Validators.minLength(5),
        Validators.pattern(/^(?=(?:.*\d){0,3}[^\d]*$)(?=.*[A-Za-z])[A-Za-z0-9 ]+$/),
      ],
    }),
    adminRole: new FormControl<'Jugador' | 'Espectador' | null>(null, {
      validators: [Validators.required],
    }),
  });

  onSubmit(): void {
    if (!this.roomId) throw new Error('Missing roomId for CreateAdminUserForm');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const user = this.userSession.createUser({
      name: this.form.controls.adminName.value,
      mode: this.form.controls.adminRole.value === 'Jugador' ? 'Jugador' : 'Espectador',
      role: 'Admin',
      roomId: this.roomId,
    });

    this.router.navigateByUrl(`/${user.roomId}`);
    this.isCreateAdminOpenChange.emit(false);
  }
}
