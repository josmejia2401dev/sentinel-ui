import { MediaUrlPipe } from '../../../../shared/pipes/media-url.pipe';
import { Component, computed, effect, inject, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { ProfileService } from '../../../../core/services/profile.service';
import { FaceCategory, Profile } from '../../../../core/models/nvr.models';

@Component({
  selector: 'app-profile-edit-dialog',
  standalone: true,
  imports: [MediaUrlPipe, 
    FormsModule,
    DialogModule,
    InputTextModule,
    SelectModule,
    ToggleSwitchModule,
    TextareaModule,
    ButtonModule,
  ],
  templateUrl: './profile-edit-dialog.component.html',
  styleUrl: './profile-edit-dialog.component.css',
})
export class ProfileEditDialogComponent {
  private readonly profileService = inject(ProfileService);
  private readonly toast = inject(MessageService);

  readonly visible = model<boolean>(false);
  readonly profile = input<Profile | null>(null);
  readonly categoryOptions = input.required<{ label: string; value: string }[]>();
  readonly relationOptions = input.required<string[]>();

  readonly profileUpdated = output<void>();

  readonly draft = signal<Profile | null>(null);
  readonly uploadingMore = signal<boolean>(false);

  readonly manualEmbeddings = computed(() =>
    (this.draft()?.embeddings || []).filter((e) => e.source === 'manual')
  );

  readonly autoEmbeddings = computed(() =>
    (this.draft()?.embeddings || []).filter((e) => e.source !== 'manual')
  );

  constructor() {
    effect(() => {
      const incoming = this.profile();
      this.draft.set(incoming ? structuredClone(incoming) : null);
    });
  }

  onAddMorePhotos(event: Event): void {
    const p = this.draft();
    const inputEl = event.target as HTMLInputElement;
    const files = inputEl.files ? Array.from(inputEl.files) : [];
    if (!p || files.length === 0) return;

    this.uploadingMore.set(true);
    this.profileService.addPhotosToProfile(p.id, files).subscribe({
      next: (res) => {
        this.uploadingMore.set(false);
        inputEl.value = '';
        this.draft.set(structuredClone(res.profile));
        this.profileUpdated.emit();
        this.toast.add({
          severity: 'success',
          summary: 'Fotos manuales agregadas',
          detail: `Se añadieron ${res.added} foto(s) protegida(s) al perfil`,
        });
      },
      error: (err) => {
        this.uploadingMore.set(false);
        inputEl.value = '';
        this.toast.add({
          severity: 'error',
          summary: 'Error al subir fotos',
          detail: err.error?.detail || 'No se detectaron rostros claros',
        });
      },
    });
  }

  removeEmbedding(profileId: string, embeddingId: string): void {
    this.profileService.deleteEmbedding(profileId, embeddingId).subscribe({
      next: (res) => {
        if (res.profile) {
          this.draft.set(structuredClone(res.profile));
        }
        this.profileUpdated.emit();
        this.toast.add({ severity: 'info', summary: 'Muestra facial eliminada' });
      },
    });
  }

  onCategoryChange(cat: FaceCategory): void {
    const p = this.draft();
    if (!p) return;
    if (cat === 'household') {
      p.lives_in_house = true;
      if (!p.relation_tag || p.relation_tag === 'Visitante') p.relation_tag = 'Residente';
    } else if (cat === 'dangerous') {
      p.lives_in_house = false;
      p.relation_tag = 'Sospechoso';
    }
  }

  save(): void {
    const e = this.draft();
    if (!e) return;
    this.profileService
      .updateProfile(e.id, {
        name: e.name,
        category: e.category,
        lives_in_house: e.lives_in_house,
        relation_tag: e.relation_tag,
        auto_learn: e.auto_learn,
        notes: e.notes,
      })
      .subscribe({
        next: () => {
          this.visible.set(false);
          this.profileUpdated.emit();
          this.toast.add({
            severity: 'success',
            summary: 'Perfil actualizado',
            detail: `Ficha de "${e.name}" guardada correctamente`,
          });
        },
        error: () =>
          this.toast.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudo guardar el perfil',
          }),
      });
  }
}