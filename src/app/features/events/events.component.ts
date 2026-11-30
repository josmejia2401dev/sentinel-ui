import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { EventService } from '../../core/services/event.service';
import { DetectionEvent, StorageStatus } from '../../core/models/nvr.models';
import { EventsTableComponent } from './components/events-table/events-table.component';
import { MediaPreviewDialogComponent } from '../../shared/components/media-preview-dialog/media-preview-dialog.component';

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [
    FormsModule,
    ButtonModule,
    ProgressBarModule,
    EventsTableComponent,
    MediaPreviewDialogComponent,
  ],
  templateUrl: './events.component.html',
  styleUrl: './events.component.css',
})
export class EventsComponent implements OnInit {
  private readonly eventService = inject(EventService);
  private readonly toast = inject(MessageService);
  private readonly confirm = inject(ConfirmationService);

  readonly events = signal<DetectionEvent[]>([]);
  readonly storage = signal<StorageStatus>({ used_gb: 0, max_gb: 30, percent: 0 });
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
    this.loadAll();
  }

  loadAll(): void {
    const minDur = this.minDurationSec() > 0 ? this.minDurationSec() : undefined;
    this.eventService.getEvents(150, minDur).subscribe((res) => {
      this.events.set(res.events);
      const validIds = new Set(res.events.map((e) => e.event_id));
      this.selectedIds.update((prev) => prev.filter((id) => validIds.has(id)));
    });
    this.eventService.getStorageStatus().subscribe((st) => this.storage.set(st));
  }

  onMinDurationChange(seconds: number): void {
    this.minDurationSec.set(Number(seconds) || 0);
    this.selectedIds.set([]);
    this.loadAll();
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

  openPlayer(ev: DetectionEvent): void {
    this.activeEvent.set(ev);
    this.playerVisible.set(true);
  }

  confirmDelete(ev: DetectionEvent, closeDialog = false): void {
    this.confirm.confirm({
      message: `¿Eliminar permanentemente el archivo "${ev.video_meta?.filename || ev.event_id}"?`,
      header: 'Confirmar Eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.eventService.deleteEvent(ev.event_id).subscribe(() => {
          if (closeDialog) this.playerVisible.set(false);
          this.selectedIds.update((prev) => prev.filter((id) => id !== ev.event_id));
          this.toast.add({
            severity: 'success',
            summary: 'Eliminado',
            detail: 'Video borrado permanentemente del disco',
          });
          this.loadAll();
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
            this.loadAll();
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
}