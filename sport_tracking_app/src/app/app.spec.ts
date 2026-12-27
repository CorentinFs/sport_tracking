import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { App } from './app';
import { UtilisateurApiService } from './utilisateur-api.service';

describe('App', () => {
  const utilisateurApi = {
    findAll: vi.fn(() => of([{ id: 1, nom: 'Camille' }])),
    create: vi.fn(() => of({ id: 2, nom: 'Alex' })),
    getHttpStatus: vi.fn(() => 0),
  };

  beforeEach(async () => {
    utilisateurApi.findAll.mockClear();
    utilisateurApi.create.mockClear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: UtilisateurApiService, useValue: utilisateurApi }],
    }).compileComponents();
  });

  it('renders the navigation and loaded local profiles', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelectorAll('.nav-item').length).toBe(4);
    expect(compiled.querySelector('#profile-select')?.textContent).toContain('Camille');
    expect(compiled.querySelector('.topbar-profile')?.textContent).toContain('Camille');
  });

  it('switches between the application views', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const chartsButton = Array.from(fixture.nativeElement.querySelectorAll('.nav-item'))
      .find((button: Element) => button.textContent?.includes('Graphiques')) as HTMLButtonElement;
    chartsButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Graphiques');
  });

  it('creates and selects a local profile', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.add-profile-button').click();
    fixture.detectChanges();

    const nameInput = fixture.nativeElement.querySelector('#profile-name') as HTMLInputElement;
    nameInput.value = ' Alex ';
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(utilisateurApi.create).toHaveBeenCalledWith({ nom: 'Alex', cleApi: null });
    expect(fixture.nativeElement.querySelector('.topbar-profile')?.textContent).toContain('Alex');
  });
});
