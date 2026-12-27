import { Component, output } from '@angular/core';

@Component({
  selector: 'app-settings-page',
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  readonly createProfile = output<void>();
}
