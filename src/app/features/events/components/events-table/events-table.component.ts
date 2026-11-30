import { MediaUrlPipe } from '../../../../shared/pipes/media-url.pipe';
import { Component, input, output } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DetectionEvent } from '../../../../core/models/nvr.models';
import { EventBadgeComponent } from '../../../../shared/components/event-badge/event-badge.component';

@Component({
  selector: 'app-events-table',
  standalone: true,
  imports: [MediaUrlPipe, DatePipe, DecimalPipe, TableModule, ButtonModule, EventBadgeComponent],
  templateUrl: './events-table.component.html',
  styleUrl: './events-table.component.css',
})
export class EventsTableComponent {
  readonly events = input.required<DetectionEvent[]>();
  readonly selectedIds = input<string[]>([]);

  readonly toggleSelection = output<string>();
  readonly previewRequested = output<DetectionEvent>();
  readonly deleteRequested = output<DetectionEvent>();

  isSelected(eventId: string): boolean {
    return this.selectedIds().includes(eventId);
  }

  formatDuration(sec?: number): string {
    if (!sec || sec <= 0) return '--:--';
    const total = Math.round(sec);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
}