import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { Utilisateur, UtilisateurApiService } from '../../utilisateur-api.service';

@Component({
  imports: [FormsModule],
  selector: 'app-profile-dialog',
  templateUrl: './profile-dialog.html',
})
export class ProfileDialog {
  readonly open = input.required<boolean>();
  readonly close = output<void>();
  readonly profileCreated = output<Utilisateur>();

  protected readonly creatingProfile = signal(false);
  protected readonly createProfileError = signal('');
  protected profileName = '';
  protected profileApiKey = '';

  private readonly utilisateurApi = inject(UtilisateurApiService);

  constructor() {
    effect(() => {
      if (this.open()) {
        this.profileName = '';
        this.profileApiKey = '';
        this.createProfileError.set('');
      }
    });
  }

  protected closeDialog(): void {
    if (!this.creatingProfile()) {
      this.close.emit();
    }
  }

  protected createProfile(): void {
    const nom = this.profileName.trim();
    if (!nom) {
      this.createProfileError.set('Le nom du profil est obligatoire.');
      return;
    }

    const cleApi = this.profileApiKey.trim();
    if (!cleApi) {
      this.createProfileError.set('La clé API Garmin est obligatoire.');
      return;
    }

    this.createProfileError.set('');
    this.creatingProfile.set(true);
    this.utilisateurApi
      .create({ nom, cleApi })
      .pipe(finalize(() => this.creatingProfile.set(false)))
      .subscribe({
        next: (user) => {
          this.profileCreated.emit(user);
          this.close.emit();
        },
        error: (error: unknown) => {
          const status = this.utilisateurApi.getHttpStatus(error);
          this.createProfileError.set(
            status === 0
              ? 'Le serveur local est injoignable. Vérifiez qu’il est démarré, puis réessayez.'
              : status === null
                ? 'Une erreur inattendue a empêché la création du profil.'
                : `La création du profil a échoué (erreur HTTP ${status}).`,
          );
        },
      });
  }
}
