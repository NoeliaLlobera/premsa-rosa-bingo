import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { BingoService } from '../../services/bingo.service';
import { Reproductor } from '../../reproductor/reproductor';

/** Segons de reproducció que cal escoltar abans de revelar el títol. */
export const SEGONS_REVELACIO_TITOL = 3;

@Component({
  selector: 'app-joc',
  imports: [Reproductor],
  templateUrl: './joc.html',
  styleUrl: './joc.css',
})
export class JocComponent {
  protected readonly bingo = inject(BingoService);
  private readonly reproductor = viewChild<Reproductor>('reproductor');

  protected readonly titolVisible = signal(false);
  protected readonly segonsRevelacio = SEGONS_REVELACIO_TITOL;

  private inicialitzat = false;

  protected readonly percentatge = computed(() => {
    const total = this.bingo.total();
    return total > 0 ? Math.round((this.bingo.jugats() / total) * 100) : 0;
  });

  constructor() {
    // Quan la pàgina es carrega (o es refresca) amb una partida ja començada,
    // espera que el manifest i el reproductor estiguin a punt i carrega
    // l'últim número. Només sona sol si venim d'iniciar la partida des de Inici.
    effect(() => {
      if (this.inicialitzat) {
        return;
      }
      const reproductor = this.reproductor();
      if (!reproductor || this.bingo.carregant() || this.bingo.error()) {
        return;
      }
      this.inicialitzat = true;
      const reproduirAra = this.bingo.consumeixAutoplayPendent();
      const actual = this.bingo.actual();
      if (actual) {
        this.titolVisible.set(false);
        reproductor.carrega(this.bingo.urlNumero(actual), reproduirAra);
      }
    });
  }

  /** Comença la partida des de la pàgina del joc. */
  protected comencaPartida(): void {
    this.novaTirada();
  }

  /** Tria i reprodueix el següent número a l'atzar. */
  protected seguent(): void {
    this.novaTirada();
  }

  /** Esborra l'historial (amb confirmació) i comença un joc nou. */
  protected nouJoc(): void {
    const confirmat = window.confirm(
      "Segur que vols començar un nou joc? S'esborrarà l'historial de números jugats.",
    );
    if (!confirmat) {
      return;
    }
    this.bingo.nouJoc();
    this.novaTirada();
  }

  protected enTemps(segons: number): void {
    if (segons >= this.segonsRevelacio) {
      this.revelaTitol();
    }
  }

  protected enFinalitzar(): void {
    this.revelaTitol();
  }

  private revelaTitol(): void {
    this.titolVisible.set(true);
  }

  private novaTirada(): void {
    const numero = this.bingo.seguentNumero();
    if (!numero) {
      return;
    }
    this.titolVisible.set(false);
    this.reproductor()?.carrega(this.bingo.urlNumero(numero), true);
  }
}
