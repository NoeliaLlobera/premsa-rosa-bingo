import { Routes } from '@angular/router';
import { HistorialComponent } from './pages/historial/historial';
import { IniciComponent } from './pages/inici/inici';
import { JocComponent } from './pages/joc/joc';
import { NumerosComponent } from './pages/numeros/numeros';

export const routes: Routes = [
  {
    path: '',
    component: IniciComponent,
    title: 'Inici · Premsa Rosa Bingo Musical',
  },
  {
    path: 'numeros',
    component: NumerosComponent,
    title: 'Números · Premsa Rosa Bingo Musical',
  },
  {
    path: 'joc',
    component: JocComponent,
    title: 'Joc · Premsa Rosa Bingo Musical',
  },
  {
    path: 'historial',
    component: HistorialComponent,
    title: 'Historial · Premsa Rosa Bingo Musical',
  },
  { path: '**', redirectTo: '' },
];
