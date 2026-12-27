import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-topbar',
  templateUrl: './topbar.html',
})
export class Topbar {
  readonly viewLabel = input.required<string>();
  readonly profileName = input<string | null>(null);

  protected readonly profileInitial = computed(
    () => this.profileName()?.trim().charAt(0).toLocaleUpperCase('fr-FR') ?? '?',
  );
}
