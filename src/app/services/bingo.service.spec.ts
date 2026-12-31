import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Numero } from '../models/numero';
import { BingoService } from './bingo.service';

const CLAU = 'premsa-rosa-bingo.v1';

const MANIFEST: Numero[] = [
  { numero: 2, titol: 'Dos', fitxer: '02.mp3' },
  { numero: 1, titol: 'U', artista: 'A', fitxer: '01.mp3' },
  { numero: 3, titol: 'Tres', artista: 'C', fitxer: '03.mp3' },
];

function creaServei(resposta: unknown = MANIFEST): {
  servei: BingoService;
  get: ReturnType<typeof vi.fn>;
} {
  const get = vi.fn(() => of(resposta));
  TestBed.configureTestingModule({
    providers: [BingoService, { provide: HttpClient, useValue: { get } }],
  });
  return { servei: TestBed.inject(BingoService), get };
}

function desaTirades(tirades: unknown): void {
  localStorage.setItem(CLAU, JSON.stringify({ versio: 1, tirades }));
}

describe('BingoService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("carrega el manifest, el valida i l'ordena per número", () => {
    const { servei } = creaServei();
    expect(servei.carregant()).toBe(false);
    expect(servei.error()).toBeNull();
    expect(servei.numeros().map((n) => n.numero)).toEqual([1, 2, 3]);
    expect(servei.total()).toBe(3);
    expect(servei.jugats()).toBe(0);
    expect(servei.disponibles().map((n) => n.numero)).toEqual([1, 2, 3]);
    expect(servei.actual()).toBeNull();
    expect(servei.totsJugats()).toBe(false);
    expect(servei.enCurs()).toBe(false);
  });

  it('descarta entrades invàlides i números duplicats del manifest', () => {
    const { servei } = creaServei([
      { numero: 1, titol: 'Bo', fitxer: '01.mp3' },
      { numero: 1, titol: 'Duplicat', fitxer: '01b.mp3' },
      { numero: '2', titol: 'Número invàlid', fitxer: '02.mp3' },
      { numero: 2, titol: '   ', fitxer: '02.mp3' },
      { numero: 3, titol: 'Sense fitxer' },
      null,
      'text',
    ]);
    expect(servei.error()).toBeNull();
    expect(servei.numeros()).toEqual([
      { numero: 1, titol: 'Bo', artista: undefined, fitxer: '01.mp3' },
    ]);
  });

  it('marca error si el manifest és buit o no és una llista', () => {
    expect(creaServei([]).servei.error()).not.toBeNull();

    TestBed.resetTestingModule();
    expect(creaServei({ no: 'és una llista' }).servei.error()).not.toBeNull();
  });

  it('marca error si el manifest no es pot carregar', () => {
    TestBed.configureTestingModule({
      providers: [
        BingoService,
        {
          provide: HttpClient,
          useValue: { get: vi.fn(() => throwError(() => new Error('xarxa'))) },
        },
      ],
    });
    const servei = TestBed.inject(BingoService);
    expect(servei.carregant()).toBe(false);
    expect(servei.error()).toBe("No s'ha pogut carregar la llista de números.");
    expect(servei.seguentNumero()).toBeNull();
  });

  it("tria tots els números a l'atzar sense repetir-los i després retorna null", () => {
    const { servei } = creaServei();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);

    const primer = servei.seguentNumero();
    expect(primer?.numero).toBe(1);
    expect(servei.actual()?.numero).toBe(1);
    expect(servei.jugats()).toBe(1);

    const segon = servei.seguentNumero();
    expect(segon?.numero).toBe(2);
    expect(servei.tirades().map((t) => t.numero)).toEqual([1, 2]);
    expect(servei.actual()?.numero).toBe(2);

    const tercer = servei.seguentNumero();
    expect(tercer?.numero).toBe(3);

    expect(servei.tirades().map((t) => t.numero)).toEqual([1, 2, 3]);
    expect(servei.disponibles()).toEqual([]);
    expect(servei.totsJugats()).toBe(true);
    expect(servei.enCurs()).toBe(false);
    expect(servei.seguentNumero()).toBeNull();
    expect(servei.jugats()).toBe(3);
  });

  it("usa tot el rang de números disponibles en triar a l'atzar", () => {
    const { servei } = creaServei();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const tirades = new Set<number>();
    for (let i = 0; i < 3; i++) {
      const numero = servei.seguentNumero();
      expect(numero).not.toBeNull();
      tirades.add(numero!.numero);
    }
    expect([...tirades].sort()).toEqual([1, 2, 3]);
    random.mockRestore();
  });

  it('marca en curs mentre queden números i deixa de fer-ho en acabar', () => {
    const { servei } = creaServei();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    servei.seguentNumero();
    expect(servei.enCurs()).toBe(true);
    expect(servei.totsJugats()).toBe(false);
    servei.seguentNumero();
    servei.seguentNumero();
    expect(servei.enCurs()).toBe(false);
    expect(servei.totsJugats()).toBe(true);
  });

  it('desa les tirades i les recupera en tornar a carregar', () => {
    const { servei } = creaServei();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    servei.seguentNumero();
    servei.seguentNumero();

    const desat = JSON.parse(localStorage.getItem(CLAU) ?? '{}');
    expect(desat.versio).toBe(1);
    expect(desat.tirades.map((t: { numero: number }) => t.numero)).toEqual([1, 2]);
    expect(typeof desat.tirades[0].instant).toBe('string');

    TestBed.resetTestingModule();
    const { servei: recuperat } = creaServei();
    expect(recuperat.tirades().map((t) => t.numero)).toEqual([1, 2]);
    expect(recuperat.actual()?.numero).toBe(2);
    expect(recuperat.jugats()).toBe(2);
    expect(recuperat.enCurs()).toBe(true);
    expect(recuperat.disponibles().map((n) => n.numero)).toEqual([3]);
  });

  it('en rehidratar descarta números desconeguts, duplicats i dades corruptes', () => {
    desaTirades([
      { numero: 2, instant: '2026-01-01T10:00:00.000Z' },
      { numero: 2, instant: '2026-01-01T10:01:00.000Z' },
      { numero: 99, instant: '2026-01-01T10:02:00.000Z' },
      { numero: 1, instant: '2026-01-01T10:03:00.000Z' },
      { numero: 3 },
      'escombraries',
    ]);

    const { servei } = creaServei();
    expect(servei.tirades().map((t) => t.numero)).toEqual([2, 1]);
    expect(servei.actual()?.numero).toBe(1);
    expect(servei.jugats()).toBe(2);

    const net = JSON.parse(localStorage.getItem(CLAU) ?? '{}');
    expect(net.tirades.map((t: { numero: number }) => t.numero)).toEqual([2, 1]);
  });

  it('ignora un estat desat amb versió incorrecta o JSON invàlid', () => {
    localStorage.setItem(
      CLAU,
      JSON.stringify({ versio: 2, tirades: [{ numero: 1, instant: 'x' }] }),
    );
    expect(creaServei().servei.tirades()).toEqual([]);

    TestBed.resetTestingModule();
    localStorage.setItem(CLAU, 'això no és json');
    expect(creaServei().servei.tirades()).toEqual([]);
  });

  it("nouJoc esborra l'historial i l'estat desat", () => {
    const { servei } = creaServei();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    servei.seguentNumero();
    servei.seguentNumero();

    servei.nouJoc();

    expect(servei.tirades()).toEqual([]);
    expect(servei.actual()).toBeNull();
    expect(servei.jugats()).toBe(0);
    expect(servei.disponibles().map((n) => n.numero)).toEqual([1, 2, 3]);
    expect(servei.totsJugats()).toBe(false);
    const desat = JSON.parse(localStorage.getItem(CLAU) ?? '{}');
    expect(desat.tirades).toEqual([]);
  });

  it("gestiona la marca d'autoplay pendent", () => {
    const { servei } = creaServei();
    expect(servei.consumeixAutoplayPendent()).toBe(false);
    servei.marcarAutoplayPendent();
    expect(servei.consumeixAutoplayPendent()).toBe(true);
    expect(servei.consumeixAutoplayPendent()).toBe(false);
  });

  it("construeix la URL de l'àudio codificant el nom del fitxer", () => {
    const { servei } = creaServei();
    expect(servei.urlNumero({ numero: 9, titol: 'X', fitxer: 'la meva cançó.mp3' })).toBe(
      'numeros/audio/la%20meva%20can%C3%A7%C3%B3.mp3',
    );
  });
});
