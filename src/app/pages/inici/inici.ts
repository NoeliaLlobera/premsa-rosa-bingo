import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BingoService } from '../../services/bingo.service';

@Component({
  selector: 'app-inici',
  imports: [RouterLink],
  templateUrl: './inici.html',
  styleUrl: './inici.css',
})
export class IniciComponent {
  protected readonly bingo = inject(BingoService);
  private readonly router = inject(Router);

  protected readonly etiquetaBoto = computed(() => {
    if (this.bingo.enCurs()) {
      return 'Continua el Bingo';
    }
    if (this.bingo.totsJugats()) {
      return 'Veure el final';
    }
    return 'Comença el Bingo';
  });

  protected comenca(): void {
    if (this.bingo.carregant() || this.bingo.error()) {
      return;
    }
    if (!this.bingo.hiHaTirades()) {
      // La primera tirada es fa aquí perquè el clic de la persona usuària
      // permeti la reproducció automàtica en arribar a la pàgina del joc.
      this.bingo.seguentNumero();
      this.bingo.marcarAutoplayPendent();
    }
    void this.router.navigateByUrl('/joc');
  }

  /** Esborra l'historial (amb confirmació) i deixa la partida a punt per començar de nou. */
  protected reinicia(): void {
    const confirmat = window.confirm(
      "Segur que vols reiniciar el joc? S'esborrarà l'historial de números jugats.",
    );
    if (!confirmat) {
      return;
    }
    this.bingo.nouJoc();
  }
}
