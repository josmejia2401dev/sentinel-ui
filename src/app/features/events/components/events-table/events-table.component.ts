import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { DetectionEvent } from '../../../../core/models/nvr.models';
import { EventBadgeComponent } from '../../../../shared/components/event-badge/event-badge.component';
import { MediaUrlPipe } from '../../../../shared/pipes/media-url.pipe';

@Component({
  selector: 'app-events-table',
  standalone: true,
  imports: [DatePipe, TableModule, ButtonModule, TooltipModule, EventBadgeComponent, MediaUrlPipe],
  templateUrl: './events-table.component.html',
  styleUrl: './events-table.component.css',
})
export class EventsTableComponent {
  readonly events = input.required<DetectionEvent[]>();
  readonly selectedIds = input<string[]>([]);

  readonly toggleSelection = output<string>();
  readonly playRequested = output<DetectionEvent>();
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