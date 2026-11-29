import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FaceCategory, Profile } from '../models/nvr.models';
import { EndpointResolverService } from './endpoint-resolver.service';

export interface CreateProfilePayload {
  name: string;
  category: FaceCategory;
  lives_in_house: boolean;
  relation_tag: string;
  notes: string;
  auto_learn: boolean;
  files: File[];
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(EndpointResolverService);

  getProfiles() {
    return this.http.get<{ profiles: Profile[] }>(this.endpoints.apiUrl('/profiles'));
  }

  createProfileWithPhotos(payload: CreateProfilePayload) {
    const form = new FormData();
    form.append('name', payload.name);
    form.append('category', payload.category);
    form.append('lives_in_house', String(payload.lives_in_house));
    form.append('relation_tag', payload.relation_tag);
    form.append('notes', payload.notes);
    form.append('auto_learn', String(payload.auto_learn));
    for (const file of payload.files) {
      form.append('files', file, file.name);
    }
    return this.http.post<{
      ok: boolean;
      profile: Profile;
      added: number;
      errors: string[];
    }>(this.endpoints.apiUrl('/profiles'), form);
  }

  addPhotosToProfile(profileId: string, files: File[]) {
    const form = new FormData();
    for (const file of files) {
      form.append('files', file, file.name);
    }
    return this.http.post<{
      ok: boolean;
      profile: Profile;
      added: number;
      errors: string[];
    }>(this.endpoints.apiUrl(`/profiles/${profileId}/photos`), form);
  }

  deleteEmbedding(profileId: string, embeddingId: string) {
    return this.http.delete<{ ok: boolean; profile: Profile }>(
      this.endpoints.apiUrl(`/profiles/${profileId}/embeddings/${embeddingId}`)
    );
  }

  updateProfile(id: string, updates: Partial<Profile>) {
    return this.http.put<{ ok: boolean }>(this.endpoints.apiUrl(`/profiles/${id}`), updates);
  }

  mergeProfiles(targetId: string, sourceIds: string[], metadata: Partial<Profile>) {
    return this.http.post<{ ok: boolean }>(this.endpoints.apiUrl('/profiles/merge'), {
      target_id: targetId,
      source_ids: sourceIds,
      ...metadata,
    });
  }

  deleteProfile(id: string) {
    return this.http.delete<{ ok: boolean }>(this.endpoints.apiUrl(`/profiles/${id}`));
  }
}
