import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BingoService } from '../../services/bingo.service';

interface TiradaVista {
  ordre: number;
  instant: string;
  numero: number;
  titol: string;
  artista?: string;
}

@Component({
  selector: 'app-historial',
  imports: [RouterLink],
  templateUrl: './historial.html',
  styleUrl: './historial.css',
})
export class HistorialComponent {
  protected readonly bingo = inject(BingoService);

  /** Tirades de la partida actual, de la més recent a la més antiga. */
  protected readonly tirades = computed<TiradaVista[]>(() => {
    const perNumero = new Map(this.bingo.numeros().map((n) => [n.numero, n]));
    return this.bingo
      .tirades()
      .map((tirada, index) => {
        const numero = perNumero.get(tirada.numero);
        if (!numero) {
          return null;
        }
        const vista: TiradaVista = {
          ordre: index + 1,
          instant: tirada.instant,
          numero: numero.numero,
          titol: numero.titol,
        };
        if (numero.artista) {
          vista.artista = numero.artista;
        }
        return vista;
      })
      .filter((vista): vista is TiradaVista => vista !== null)
      .reverse();
  });

  protected formatInstant(instant: string): string {
    const data = new Date(instant);
    if (Number.isNaN(data.getTime())) {
      return '';
    }
    return data.toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' });
  }
}
