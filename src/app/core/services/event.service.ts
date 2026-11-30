import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { DetectionEvent, StorageStatus } from '../models/nvr.models';
import { EndpointResolverService } from './endpoint-resolver.service';

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(EndpointResolverService);

  getEvents(limit = 50, minDurationSec?: number) {
    let params = new HttpParams().set('limit', limit);
    if (minDurationSec && minDurationSec > 0) {
      params = params.set('min_duration_sec', minDurationSec);
    }
    return this.http.get<{ events: DetectionEvent[] }>(this.endpoints.apiUrl('/events'), {
      params,
    });
  }

  getStorage() {
    return this.http.get<StorageStatus>(this.endpoints.apiUrl('/events/storage'));
  }

  getStorageStatus() {
    return this.getStorage();
  }

  deleteEvent(eventId: string) {
    return this.http.delete<{ ok: boolean }>(this.endpoints.apiUrl(`/events/${eventId}`));
  }

  bulkDeleteEvents(eventIds: string[]) {
    return this.http.post<{ ok: boolean; deleted_count: number }>(
      this.endpoints.apiUrl('/events/bulk-delete'),
      { event_ids: eventIds }
    );
  }
}