import { Component, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { CameraConfig } from '../../../../core/models/nvr.models';

@Component({
  selector: 'app-camera-connection-tab',
  standalone: true,
  imports: [FormsModule, InputTextModule, ToggleSwitchModule],
  templateUrl: './camera-connection-tab.component.html',
  styleUrl: './camera-connection-tab.component.css',
})
export class CameraConnectionTabComponent {
  readonly camera = input.required<CameraConfig>();
  readonly isNew = input<boolean>(false);
}
