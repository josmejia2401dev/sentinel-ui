import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ButtonModule } from 'primeng/button';
import { CameraConfig } from '../../../../core/models/nvr.models';

@Component({
  selector: 'app-camera-ptz-tab',
  standalone: true,
  imports: [
    FormsModule,
    InputTextModule,
    InputNumberModule,
    ToggleSwitchModule,
    ButtonModule,
  ],
  templateUrl: './camera-ptz-tab.component.html',
  styleUrl: './camera-ptz-tab.component.css',
})
export class CameraPtzTabComponent {
  readonly camera = input.required<CameraConfig>();
  readonly isNew = input<boolean>(false);
  readonly savingHome = input<boolean>(false);

  readonly saveHomeRequested = output<CameraConfig>();
}
