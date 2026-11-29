import { Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { CameraConfig } from '../../../../core/models/nvr.models';

export interface PtzMoveEvent {
  pan: number;
  tilt: number;
}

@Component({
  selector: 'app-ptz-control-pad',
  standalone: true,
  imports: [ButtonModule],
  templateUrl: './ptz-control-pad.component.html',
  styleUrl: './ptz-control-pad.component.css',
})
export class PtzControlPadComponent {
  readonly activeConfig = input<CameraConfig | null>(null);
  readonly savingHome = input<boolean>(false);

  readonly moveRequested = output<PtzMoveEvent>();
  readonly homeRequested = output<void>();
  readonly presetRequested = output<string>();
  readonly saveHomeRequested = output<void>();

  move(pan: number, tilt: number): void {
    this.moveRequested.emit({ pan, tilt });
  }
}
