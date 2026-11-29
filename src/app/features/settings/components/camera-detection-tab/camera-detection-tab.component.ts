import { Component, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SliderModule } from 'primeng/slider';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { CameraConfig } from '../../../../core/models/nvr.models';

@Component({
  selector: 'app-camera-detection-tab',
  standalone: true,
  imports: [DecimalPipe, FormsModule, SliderModule, InputNumberModule, ToggleSwitchModule],
  templateUrl: './camera-detection-tab.component.html',
  styleUrl: './camera-detection-tab.component.css',
})
export class CameraDetectionTabComponent {
  readonly camera = input.required<CameraConfig>();
}
