import { Component } from '@angular/core';
import { CreateGameForm } from '../../components/organisms/create-game-form/create-game-form';

@Component({
  selector: 'app-home',
  imports: [CreateGameForm],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class HomePage {}
