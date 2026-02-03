import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputComponent } from '../../atoms/input/input';
import { Button } from '../../atoms/button/button';
import { RoomStorageService } from '../../../services/room-storage.service';
import { CreateAdminUserForm } from '../../molecules/create-admin-user-form/create-admin-user-form';

type CreateGameFormModel = {
  name: FormControl<string>;
};

@Component({
  selector: 'app-create-game-form',
  standalone: true,
  imports: [ReactiveFormsModule, InputComponent, Button, CreateAdminUserForm],
  templateUrl: './create-game-form.html',
  styleUrl: './create-game-form.scss',
})
export class CreateGameForm {
  isCreateAdminOpen = signal(false);

  roomId = signal<string | null>(null);

  constructor(private readonly roomStorage: RoomStorageService) {}

  form = new FormGroup<CreateGameFormModel>({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(20),
        Validators.minLength(5),
        Validators.pattern(/^(?=(?:.*\d){0,3}[^\d]*$)(?=.*[A-Za-z])[A-Za-z0-9 ]+$/),
      ],
    }),
  });

  get name(): FormControl<string> {
    return this.form.controls.name;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const name = this.name.value.trim();

    const room = this.roomStorage.createRoom(name);

    this.roomId.set(room.id);
    this.isCreateAdminOpen.set(true);
  }

  onCloseAdminModal(): void {
    this.isCreateAdminOpen.set(false);
  }
}
