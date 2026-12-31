import { Component, inject } from '@angular/core';
import { BingoService } from '../../services/bingo.service';

@Component({
  selector: 'app-numeros',
  templateUrl: './numeros.html',
  styleUrl: './numeros.css',
})
export class NumerosComponent {
  protected readonly bingo = inject(BingoService);
}
