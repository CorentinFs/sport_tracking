import { Component, input, output, signal } from '@angular/core';
import { NavigationItem, ViewId } from '../../app.types';
import { Utilisateur } from '../../utilisateur-api.service';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly activeView = input.required<ViewId>();
  readonly navigation = input.required<ReadonlyArray<NavigationItem>>();
  readonly activeUserId = input.required<number | null>();
  readonly users = input.required<ReadonlyArray<Utilisateur>>();
  readonly loadingUsers = input.required<boolean>();
  readonly usersError = input.required<string>();

  readonly viewChange = output<ViewId>();
  readonly profileSelectionChange = output<number>();
  readonly createProfile = output<void>();

  protected readonly pinned = signal(false);

  protected togglePinned(): void {
    this.pinned.update((pinned) => !pinned);
  }

  protected onProfileSelectionChange(event: Event): void {
    const selectedValue = Number((event.target as HTMLSelectElement).value);
    if (Number.isSafeInteger(selectedValue) && selectedValue > 0) {
      this.profileSelectionChange.emit(selectedValue);
    }
  }
}
