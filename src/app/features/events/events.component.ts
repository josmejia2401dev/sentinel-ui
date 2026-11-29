import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { ConfirmationService, MessageService } from 'primeng/api';
import { EventService } from '../../core/services/event.service';
import { CameraService } from '../../core/services/camera.service';
import { CameraConfig, DetectionEvent } from '../../core/models/nvr.models';
import { EventsTableComponent } from './components/events-table/events-table.component';
import { MediaPreviewDialogComponent } from '../../shared/components/media-preview-dialog/media-preview-dialog.component';

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [
    FormsModule,
    ButtonModule,
    SelectModule,
    EventsTableComponent,
    MediaPreviewDialogComponent,
  ],
  templateUrl: './events.component.html',
  styleUrl: './events.component.css',
})
export class EventsComponent implements OnInit {
  private readonly eventService = inject(EventService);
  private readonly cameraService = inject(CameraService);
  private readonly confirm = inject(ConfirmationService);
  private readonly toast = inject(MessageService);

  readonly events = signal<DetectionEvent[]>([]);
  readonly cameraFilterOptions = signal<CameraConfig[]>([]);
  selectedCameraFilter: string | undefined = undefined;

  readonly playerVisible = signal<boolean>(false);
  readonly activeEvent = signal<DetectionEvent | null>(null);

  ngOnInit(): void {
    this.cameraService.getAllConfigs().subscribe((res) => this.cameraFilterOptions.set(res.cameras));
    this.loadEvents();
  }

  loadEvents(): void {
    this.eventService
      .getEvents(100, this.selectedCameraFilter || undefined)
      .subscribe((res) => this.events.set(res.events));
  }

  openPreview(ev: DetectionEvent): void {
    this.activeEvent.set(ev);
    this.playerVisible.set(true);
  }

  confirmDelete(ev: DetectionEvent, closeDialog = false): void {
    this.confirm.confirm({
      message: `¿Eliminar permanentemente la grabación "${ev.event_id}" del disco?`,
      header: 'Confirmar eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.eventService.deleteEvent(ev.event_id).subscribe(() => {
          if (closeDialog) {
            this.playerVisible.set(false);
            this.activeEvent.set(null);
          }
          this.toast.add({
            severity: 'success',
            summary: 'Eliminado',
            detail: 'Grabación y metadatos eliminados del disco',
          });
          this.loadEvents();
        });
      },
    });
  }
  confirmDeleteAll(): void {
    this.confirm.confirm({
      message: '¿Eliminar TODOS los eventos, capturas y videos del sistema?',
      header: 'Vaciar Historial Completo',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, vaciar todo',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.eventService.deleteAllEvents().subscribe(() => {
          this.toast.add({
            severity: 'success',
            summary: 'Sistema limpio',
            detail: 'Todos los eventos y archivos multimedia fueron eliminados',
          });
          this.loadEvents();
        });
      },
    });
  }
}
