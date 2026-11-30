import { Component, computed, input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { EventClassification } from '../../../core/models/nvr.models';

@Component({
  selector: 'app-event-badge',
  standalone: true,
  imports: [TagModule],
  templateUrl: './event-badge.component.html',
  styleUrl: './event-badge.component.css',
})
export class EventBadgeComponent {
  readonly eventType = input.required<EventClassification>();
  readonly detectedNames = input<string[] | undefined>(undefined);
  readonly compact = input<boolean>(false);

  readonly label = computed(() => {
    const type = this.eventType();
    const names = this.compact() ? '' : this.detectedNames()?.join(', ') || '';

    if (type === 'household') return names ? `CASA (${names})` : 'CASA';
    if (type === 'known') return names ? `CONOCIDO (${names})` : 'CONOCIDO';
    if (type === 'dangerous') return names ? `PELIGROSO (${names})` : 'PELIGROSO';
    if (type === 'animal') return names ? `ANIMAL (${names})` : 'ANIMAL';
    if (type === 'motion') return 'MOVIMIENTO';
    return names ? `DESCONOCIDO (${names})` : 'DESCONOCIDO';
  });

  readonly severity = computed<'success' | 'secondary' | 'warn' | 'danger' | 'info'>(() => {
    const type = this.eventType();
    if (type === 'household') return 'success';
    if (type === 'known') return 'info';
    if (type === 'dangerous') return 'danger';
    if (type === 'animal') return 'secondary';
    return 'warn';
  });
}