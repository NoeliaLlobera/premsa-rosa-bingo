import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Numero, Tirada } from '../models/numero';

const CLAU_EMAGATZEMATGE = 'premsa-rosa-bingo.v1';
const VERSIO_ESTAT = 1;
const URL_MANIFEST = 'numeros/numeros.json';
const PREFIX_AUDIO = 'numeros/audio/';

interface EstatDesat {
  versio: number;
  tirades: Tirada[];
}

/**
 * Estat i regles del joc: catàleg de números, tirades fetes i persistència
 * a localStorage perquè un refresc no faci perdre la partida.
 */
@Injectable({ providedIn: 'root' })
export class BingoService {
  private readonly http = inject(HttpClient);

  private readonly numerosSignal = signal<Numero[]>([]);
  private readonly tiradesSignal = signal<Tirada[]>([]);

  readonly carregant = signal(true);
  readonly error = signal<string | null>(null);

  private readonly autoplayPendentSignal = signal(false);

  readonly numeros = this.numerosSignal.asReadonly();
  readonly tirades = this.tiradesSignal.asReadonly();

  readonly total = computed(() => this.numerosSignal().length);
  readonly jugats = computed(() => this.tiradesSignal().length);

  /** Números que encara no s'han jugat, en l'ordre del manifest. */
  readonly disponibles = computed(() => {
    const jugats = new Set(this.tiradesSignal().map((t) => t.numero));
    return this.numerosSignal().filter((n) => !jugats.has(n.numero));
  });

  readonly queden = computed(() => this.disponibles().length);

  /** Últim número jugat (el que ha de sonar al reproductor). */
  readonly actual = computed<Numero | null>(() => {
    const tirades = this.tiradesSignal();
    if (!tirades.length) {
      return null;
    }
    const ultima = tirades[tirades.length - 1];
    return this.numerosSignal().find((n) => n.numero === ultima.numero) ?? null;
  });

  readonly hiHaTirades = computed(() => this.tiradesSignal().length > 0);
  readonly totsJugats = computed(() => this.total() > 0 && this.queden() === 0);
  readonly enCurs = computed(() => this.hiHaTirades() && !this.totsJugats());

  constructor() {
    this.carregaNumeros();
  }

  /** URL relativa del fitxer d'àudio d'un número. */
  urlNumero(numero: Numero): string {
    return `${PREFIX_AUDIO}${encodeURIComponent(numero.fitxer)}`;
  }

  /**
   * Tria a l'atzar un número no jugat, el marca com a jugat i el retorna.
   * Retorna `null` si no es pot jugar (encara carrega, error o no en queden).
   */
  seguentNumero(): Numero | null {
    if (this.carregant() || this.error()) {
      return null;
    }
    const disponibles = this.disponibles();
    if (!disponibles.length) {
      return null;
    }
    const triat = disponibles[Math.floor(Math.random() * disponibles.length)];
    const tirada: Tirada = { numero: triat.numero, instant: new Date().toISOString() };
    this.tiradesSignal.update((tirades) => [...tirades, tirada]);
    this.desa();
    return triat;
  }

  /** Esborra l'historial i deixa el joc a punt per començar de nou. */
  nouJoc(): void {
    this.tiradesSignal.set([]);
    this.autoplayPendentSignal.set(false);
    this.desa();
  }

  /** Marca que el proper número que es mostri a /joc ha de sonar tot sol. */
  marcarAutoplayPendent(): void {
    this.autoplayPendentSignal.set(true);
  }

  /** Retorna i neteja la marca d'autoplay. */
  consumeixAutoplayPendent(): boolean {
    const pendent = this.autoplayPendentSignal();
    this.autoplayPendentSignal.set(false);
    return pendent;
  }

  private carregaNumeros(): void {
    this.http.get<unknown>(URL_MANIFEST).subscribe({
      next: (dades) => {
        const numeros = this.validaManifest(dades);
        if (!numeros.length) {
          this.error.set('La llista de números és buida o no és vàlida.');
          this.carregant.set(false);
          return;
        }
        this.numerosSignal.set(numeros);
        this.rehidrata(numeros);
        this.carregant.set(false);
      },
      error: () => {
        this.error.set("No s'ha pogut carregar la llista de números.");
        this.carregant.set(false);
      },
    });
  }

  private validaManifest(dades: unknown): Numero[] {
    if (!Array.isArray(dades)) {
      return [];
    }
    const vistos = new Set<number>();
    const numeros: Numero[] = [];
    for (const entrada of dades) {
      if (typeof entrada !== 'object' || entrada === null) {
        continue;
      }
      const { numero, titol, artista, fitxer } = entrada as Record<string, unknown>;
      if (
        typeof numero !== 'number' ||
        !Number.isFinite(numero) ||
        typeof titol !== 'string' ||
        !titol.trim() ||
        typeof fitxer !== 'string' ||
        !fitxer.trim() ||
        vistos.has(numero)
      ) {
        continue;
      }
      vistos.add(numero);
      numeros.push({
        numero,
        titol: titol.trim(),
        artista: typeof artista === 'string' && artista.trim() ? artista.trim() : undefined,
        fitxer: fitxer.trim(),
      });
    }
    return numeros.sort((a, b) => a.numero - b.numero);
  }

  private rehidrata(numeros: Numero[]): void {
    const desat = this.llegeix();
    if (!desat) {
      return;
    }
    const valids = new Set(numeros.map((n) => n.numero));
    const vistos = new Set<number>();
    const tirades: Tirada[] = [];
    for (const tirada of desat.tirades) {
      if (
        typeof tirada.numero === 'number' &&
        valids.has(tirada.numero) &&
        !vistos.has(tirada.numero) &&
        typeof tirada.instant === 'string'
      ) {
        vistos.add(tirada.numero);
        tirades.push({ numero: tirada.numero, instant: tirada.instant });
      }
    }
    const netejat = tirades.length !== desat.tirades.length;
    this.tiradesSignal.set(tirades);
    if (netejat) {
      this.desa();
    }
  }

  private llegeix(): EstatDesat | null {
    try {
      const cru = localStorage.getItem(CLAU_EMAGATZEMATGE);
      if (!cru) {
        return null;
      }
      const desat = JSON.parse(cru) as Partial<EstatDesat>;
      if (desat.versio !== VERSIO_ESTAT || !Array.isArray(desat.tirades)) {
        return null;
      }
      return { versio: VERSIO_ESTAT, tirades: desat.tirades };
    } catch {
      return null;
    }
  }

  private desa(): void {
    try {
      const estat: EstatDesat = { versio: VERSIO_ESTAT, tirades: this.tiradesSignal() };
      localStorage.setItem(CLAU_EMAGATZEMATGE, JSON.stringify(estat));
    } catch {
      // Sense emmagatzematge (navegació privada o quota plena): el joc continua.
    }
  }
}
