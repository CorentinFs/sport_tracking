import { Component, inject, output } from '@angular/core';
import { UpdateService } from '../../update.service';

@Component({
  selector: 'app-settings-page',
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  readonly updates = inject(UpdateService);
  readonly createProfile = output<void>();
}
