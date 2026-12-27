import { Component, input } from '@angular/core';

@Component({
  selector: 'app-home-page',
  templateUrl: './home-page.html',
})
export class HomePage {
  readonly profileName = input<string | null>(null);
}
