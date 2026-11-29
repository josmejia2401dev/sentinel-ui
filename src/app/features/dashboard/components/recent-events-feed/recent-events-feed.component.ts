import { MediaUrlPipe } from '../../../../shared/pipes/media-url.pipe';
import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DetectionEvent } from '../../../../core/models/nvr.models';
import { EventBadgeComponent } from '../../../../shared/components/event-badge/event-badge.component';

@Component({
  selector: 'app-recent-events-feed',
  standalone: true,
  imports: [MediaUrlPipe, DatePipe, RouterLink, ButtonModule, EventBadgeComponent],
  templateUrl: './recent-events-feed.component.html',
  styleUrl: './recent-events-feed.component.css',
})
export class RecentEventsFeedComponent {
  readonly events = input.required<DetectionEvent[]>();

  readonly previewRequested = output<DetectionEvent>();
  readonly deleteRequested = output<DetectionEvent>();
}
