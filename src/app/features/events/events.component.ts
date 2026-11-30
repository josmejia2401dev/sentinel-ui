import { Component, OnInit, computed, inject, signal } from '@angular/core';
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
  readonly minDurationSec = signal<number>(0);
  readonly selectedIds = signal<string[]>([]);
  readonly deletingBulk = signal<boolean>(false);

  readonly playerVisible = signal<boolean>(false);
  readonly activeEvent = signal<DetectionEvent | null>(null);

  readonly allSelected = computed(() => {
    const list = this.events();
    const sel = this.selectedIds();
    return list.length > 0 && list.every((ev) => sel.includes(ev.event_id));
  });

  ngOnInit(): void {
    this.cameraService.getAllConfigs().subscribe((res) => this.cameraFilterOptions.set(res.cameras));
    this.loadEvents();
  }

  loadEvents(): void {
    const minDur = this.minDurationSec() > 0 ? this.minDurationSec() : undefined;
    this.eventService
      .getEvents(150, this.selectedCameraFilter || undefined, minDur)
      .subscribe((res) => {
        this.events.set(res.events);
        const validIds = new Set(res.events.map((e) => e.event_id));
        this.selectedIds.update((prev) => prev.filter((id) => validIds.has(id)));
      });
  }

  onMinDurationChange(seconds: number): void {
    this.minDurationSec.set(Number(seconds) || 0);
    this.selectedIds.set([]);
    this.loadEvents();
  }

  toggleSelectOne(eventId: string): void {
    this.selectedIds.update((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    );
  }

  toggleSelectAll(): void {
    if (this.allSelected()) {
      this.selectedIds.set([]);
    } else {
      this.selectedIds.set(this.events().map((e) => e.event_id));
    }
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
          this.selectedIds.update((prev) => prev.filter((id) => id !== ev.event_id));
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

  confirmBulkDelete(): void {
    const ids = this.selectedIds();
    if (ids.length === 0) return;

    this.confirm.confirm({
      message: `¿Eliminar permanentemente los ${ids.length} video(s) seleccionado(s) del disco?`,
      header: 'Eliminación Múltiple',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: `Eliminar (${ids.length})`,
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.deletingBulk.set(true);
        this.eventService.bulkDeleteEvents(ids).subscribe({
          next: (res) => {
            this.deletingBulk.set(false);
            this.selectedIds.set([]);
            this.toast.add({
              severity: 'success',
              summary: 'Videos eliminados',
              detail: `Se eliminaron ${res.deleted_count} grabación(es) del disco`,
            });
            this.loadEvents();
          },
          error: () => {
            this.deletingBulk.set(false);
            this.toast.add({
              severity: 'error',
              summary: 'Error',
              detail: 'No se pudieron eliminar los videos seleccionados',
            });
          },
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
          this.selectedIds.set([]);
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