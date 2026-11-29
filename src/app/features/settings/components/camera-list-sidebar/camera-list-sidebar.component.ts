import { Component, input, output } from '@angular/core';
import { NgClass } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { CameraConfig } from '../../../../core/models/nvr.models';

@Component({
  selector: 'app-camera-list-sidebar',
  standalone: true,
  imports: [NgClass, ButtonModule, TagModule],
  templateUrl: './camera-list-sidebar.component.html',
  styleUrl: './camera-list-sidebar.component.css',
})
export class CameraListSidebarComponent {
  readonly cameras = input.required<CameraConfig[]>();
  readonly selectedCameraId = input<string | null>(null);
  readonly isNew = input<boolean>(false);

  readonly cameraSelected = output<CameraConfig>();
  readonly newCameraRequested = output<void>();
}
