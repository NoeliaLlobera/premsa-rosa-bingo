# Premsa Rosa · Bingo Musical

Aplicació web senzilla feta amb Angular per jugar al bingo musical de la colla **Premsa Rosa**: els números són notes de veu o cançons, i l'aplicació treu números a l'atzar i els reprodueix.

## Què fa

- **Inici** (`/#/`): botó gran per començar el bingo (o continuar-lo si ja està en marxa), botó per reiniciar la partida i enllaços a la resta de pàgines.
- **Números** (`/#/numeros`): graella amb tots els números disponibles i el títol de cada cançó.
- **Joc** (`/#/joc`): treu un número a l'atzar sense repetir-lo i reprodueix l'àudio automàticament. El títol queda amagat fins que s'escolten **3 segons** de cançó (o fins que acaba la pista, si dura menys). Inclou un reproductor propi amb play/pausa, tornar a començar, barra de progrés, silenci i volum.
- **Historial** (`/#/historial`): llista dels números jugats en la partida actual, del més recent al més antic, amb l'ordre i l'hora.
- **Nou joc**: demana confirmació, esborra l'historial i comença una partida nova. Quan ja s'han jugat tots els números apareix el missatge de final de partida.

La partida es desa al `localStorage` del navegador, així que refrescar la pàgina no fa perdre el progrés ni l'historial. El joc està pensat per fer-lo servir en un sol dispositiu (el de qui porta el bingo).

## Afegir les cançons de veritat

Ara mateix hi ha **5 pistes d'exemple** generades amb tons per poder provar l'aplicació. Per posar-hi les cançons o notes de veu reals:

1. Copia els fitxers d'àudio dins de `public/numeros/audio/`. Qualsevol format que reprodueixi el navegador (MP3, M4A, OGG, WAV…) funciona; MP3 és el més compatible.
2. Edita `public/numeros/numeros.json` i canvia les entrades d'exemple per les teves:

   ```json
   [
     {
       "numero": 1,
       "titol": "Nom de la cançó o de la nota de veu",
       "artista": "Opcional",
       "fitxer": "01.mp3"
     }
   ]
   ```

   - `numero`: ha de ser únic. És el número del bingo.
   - `titol`: obligatori.
   - `artista`: opcional.
   - `fitxer`: nom del fitxer dins de `public/numeros/audio/`.

3. Esborra les pistes d'exemple que no facin servir.

Les rutes dels àudios i del manifest són relatives a la base de l'aplicació, així que funciona igual en local que penjat en un subdirectori de GitHub Pages.

## Desenvolupament

Cal tenir Node 24 i pnpm.

```bash
pnpm install
pnpm start        # http://localhost:4200
pnpm test -- --watch=false
pnpm build        # sortida a dist/premsa-rosa-bingo/browser
```

## Desplegament a GitHub Pages

El repositori encara no està configurat. Quan ho vulguis fer:

1. Crea el repositori a GitHub i puja-hi el projecte (branca `main`).
2. A **Settings → Pages → Build and deployment**, tria **GitHub Actions** com a origen.
3. El workflow `.github/workflows/deploy.yml` ja està preparat: compila amb la ruta base correcta (tant per a un lloc de projecte `usuari.github.io/repo/` com per a un lloc d'usuari `usuari.github.io/`) i publica a GitHub Pages cada cop que es fa un push a `main`.

Els àudios van dins del repositori, així que tingues en compte els límits de GitHub Pages (1 GB per al lloc i 100 MB per fitxer). Amb el pla gratuït, el repositori ha de ser públic per poder publicar Pages.

Les rutes fan servir hash (`/#/joc`, `/#/numeros`…), de manera que refrescar qualsevol pàgina funciona directament a GitHub Pages sense configurar redireccions.

## Estructura

```
public/numeros/
  numeros.json          # manifest de números (títol, artista, fitxer)
  audio/                # fitxers d'àudio
src/app/
  models/numero.ts      # interfícies Numero i Tirada
  services/bingo.service.ts   # estat, sorteig, historial i persistència
  reproductor/          # reproductor d'àudio propi
  pages/
    inici/              # pàgina d'inici
    numeros/            # catàleg de números
    joc/                # partida: sorteig, revelació del títol i final
    historial/          # números jugats
```
