/** Un número del bingo: una pista d'àudio amb el seu títol. */
export interface Numero {
  /** Número del bingo (1..N). */
  numero: number;
  /** Títol de la cançó o nota de veu. */
  titol: string;
  /** Artista o autor, opcional. */
  artista?: string;
  /** Nom del fitxer dins de `public/numeros/audio/`. */
  fitxer: string;
}

/** Un número que ja s'ha jugat, amb el moment exacte de la tirada. */
export interface Tirada {
  numero: number;
  /** Instant de la tirada en format ISO 8601. */
  instant: string;
}
