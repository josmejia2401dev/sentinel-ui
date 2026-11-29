import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DetectionEvent, StorageStatus } from '../models/nvr.models';
import { EndpointResolverService } from './endpoint-resolver.service';

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(EndpointResolverService);

  getEvents(limit = 50, cameraId?: string) {
    const params: Record<string, string | number> = { limit };
    if (cameraId) params['camera_id'] = cameraId;
    return this.http.get<{ events: DetectionEvent[] }>(this.endpoints.apiUrl('/events'), {
      params,
    });
  }

  deleteEvent(eventId: string) {
    return this.http.delete<{ ok: boolean }>(this.endpoints.apiUrl(`/events/${eventId}`));
  }

  deleteAllEvents() {
    return this.http.delete<{ ok: boolean }>(this.endpoints.apiUrl('/events'));
  }

  getStorage() {
    return this.http.get<StorageStatus>(this.endpoints.apiUrl('/events/storage'));
  }
}
