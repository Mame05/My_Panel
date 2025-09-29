// projects/panel-app/src/app/app.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet], // PAS ResponsiveLayoutComponent ici
  template: '<router-outlet></router-outlet>',
  styles: []
})
export class App {
  title = 'panel-app';
}
