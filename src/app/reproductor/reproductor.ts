import { Component, OnDestroy, output, signal } from '@angular/core';

/**
 * Reproductor d'àudio propi (estil rosa) per a una sola pista.
 * El component pare controla què sona amb `carrega()` i rep el temps
 * de reproducció i el final de la pista mitjançant outputs.
 */
@Component({
  selector: 'app-reproductor',
  templateUrl: './reproductor.html',
  styleUrl: './reproductor.css',
})
export class Reproductor implements OnDestroy {
  private readonly audio = new Audio();

  readonly reproduint = signal(false);
  readonly temps = signal(0);
  readonly durada = signal(0);
  readonly volum = signal(1);
  readonly silenciat = signal(false);
  readonly hiHaAudio = signal(false);

  /** S'emet a cada actualització del temps de reproducció (en segons). */
  readonly tempsActual = output<number>();
  /** S'emet quan la pista arriba al final. */
  readonly reproduccioFinalitzada = output<void>();

  private readonly enReproduir = (): void => {
    this.reproduint.set(true);
  };

  private readonly enPausar = (): void => {
    this.reproduint.set(false);
  };

  private readonly enTemps = (): void => {
    const segons = this.audio.currentTime;
    this.temps.set(segons);
    this.tempsActual.emit(segons);
  };

  private readonly enDurada = (): void => {
    const durada = this.audio.duration;
    this.durada.set(Number.isFinite(durada) ? durada : 0);
  };

  private readonly enAcabar = (): void => {
    this.reproduint.set(false);
    this.enDurada();
    this.temps.set(this.durada());
    this.reproduccioFinalitzada.emit();
  };

  constructor() {
    this.audio.preload = 'metadata';
    this.audio.addEventListener('play', this.enReproduir);
    this.audio.addEventListener('pause', this.enPausar);
    this.audio.addEventListener('timeupdate', this.enTemps);
    this.audio.addEventListener('durationchange', this.enDurada);
    this.audio.addEventListener('loadedmetadata', this.enDurada);
    this.audio.addEventListener('ended', this.enAcabar);
  }

  ngOnDestroy(): void {
    this.audio.removeEventListener('play', this.enReproduir);
    this.audio.removeEventListener('pause', this.enPausar);
    this.audio.removeEventListener('timeupdate', this.enTemps);
    this.audio.removeEventListener('durationchange', this.enDurada);
    this.audio.removeEventListener('loadedmetadata', this.enDurada);
    this.audio.removeEventListener('ended', this.enAcabar);
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
  }

  /** Carrega una pista nova i, si es demana, la reprodueix. */
  carrega(url: string, reproduirAra = true): void {
    this.audio.pause();
    this.temps.set(0);
    this.durada.set(0);
    this.reproduint.set(false);
    this.hiHaAudio.set(Boolean(url));
    if (!url) {
      this.audio.removeAttribute('src');
      this.audio.load();
      return;
    }
    this.audio.src = url;
    this.audio.load();
    if (reproduirAra) {
      this.reprodueix();
    }
  }

  /** Reprodueix o posa en pausa segons l'estat actual. */
  alterna(): void {
    if (!this.hiHaAudio()) {
      return;
    }
    if (this.audio.paused) {
      this.reprodueix();
    } else {
      this.audio.pause();
    }
  }

  /** Torna a començar la pista des del principi. */
  reinicia(): void {
    if (!this.hiHaAudio()) {
      return;
    }
    this.audio.currentTime = 0;
    this.temps.set(0);
    this.reprodueix();
  }

  /** Activa o silencia el so. */
  alternaSilenci(): void {
    if (!this.hiHaAudio()) {
      return;
    }
    this.audio.muted = !this.audio.muted;
    this.silenciat.set(this.audio.muted);
  }

  seekDesDeInput(event: Event): void {
    const valor = Number((event.target as HTMLInputElement).value);
    this.seek(valor);
  }

  volumDesDeInput(event: Event): void {
    const valor = Number((event.target as HTMLInputElement).value) / 100;
    if (!Number.isFinite(valor)) {
      return;
    }
    const volum = Math.min(1, Math.max(0, valor));
    this.audio.volume = volum;
    this.volum.set(volum);
    if (volum > 0 && this.audio.muted) {
      this.audio.muted = false;
      this.silenciat.set(false);
    }
  }

  formatTemps(segons: number): string {
    const total = Number.isFinite(segons) && segons > 0 ? Math.floor(segons) : 0;
    const minuts = Math.floor(total / 60);
    const resta = total % 60;
    return `${minuts}:${resta.toString().padStart(2, '0')}`;
  }

  private reprodueix(): void {
    this.audio.play()?.catch(() => {
      // El navegador pot bloquejar la reproducció automàtica: queda en pausa
      // i la persona pot prémer el botó de reproduir.
      this.reproduint.set(false);
    });
  }

  private seek(segons: number): void {
    if (!this.hiHaAudio() || !Number.isFinite(segons)) {
      return;
    }
    const durada = this.durada();
    const desti = durada > 0 ? Math.min(durada, Math.max(0, segons)) : 0;
    this.audio.currentTime = desti;
    this.temps.set(desti);
    this.tempsActual.emit(desti);
  }
}
