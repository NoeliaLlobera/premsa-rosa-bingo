import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the Premsa Rosa brand and navigation', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.marca-text')?.textContent).toContain('Premsa Rosa');
    const enllacos = Array.from(compiled.querySelectorAll('.navegacio a')).map((a) =>
      a.textContent?.trim(),
    );
    expect(enllacos).toEqual(['Inici', 'Números', 'Joc', 'Historial']);
  });
});
