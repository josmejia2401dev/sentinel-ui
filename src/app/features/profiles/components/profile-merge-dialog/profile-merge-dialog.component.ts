import { Component, effect, inject, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { ProfileService } from '../../../../core/services/profile.service';
import { FaceCategory, Profile } from '../../../../core/models/nvr.models';

@Component({
  selector: 'app-profile-merge-dialog',
  standalone: true,
  imports: [
    FormsModule,
    DialogModule,
    InputTextModule,
    SelectModule,
    ToggleSwitchModule,
    ButtonModule,
  ],
  templateUrl: './profile-merge-dialog.component.html',
  styleUrl: './profile-merge-dialog.component.css',
})
export class ProfileMergeDialogComponent {
  private readonly profileService = inject(ProfileService);
  private readonly toast = inject(MessageService);

  readonly visible = model<boolean>(false);
  readonly selectedIds = input.required<string[]>();
  readonly profiles = input.required<Profile[]>();
  readonly categoryOptions = input.required<{ label: string; value: string }[]>();
  readonly relationOptions = input.required<string[]>();

  readonly merged = output<void>();

  mergeForm = {
    name: '',
    category: 'known' as FaceCategory,
    relation_tag: 'Vecino',
    lives_in_house: false,
  };

  constructor() {
    effect(() => {
      if (this.visible()) {
        const ids = this.selectedIds();
        const first = this.profiles().find((p) => p.id === ids[0]);
        this.mergeForm = {
          name: first?.name.startsWith('Desconocido') ? '' : first?.name || '',
          category: first?.category === 'unidentified' ? 'known' : first?.category || 'known',
          relation_tag: first?.relation_tag || 'Vecino',
          lives_in_house: first?.lives_in_house || false,
        };
      }
    });
  }

  executeMerge(): void {
    const ids = this.selectedIds();
    if (ids.length < 2) return;
    const [targetId, ...sourceIds] = ids;

    this.profileService
      .mergeProfiles(targetId, sourceIds, {
        name: this.mergeForm.name.trim() || `Persona #${targetId.slice(-4).toUpperCase()}`,
        category: this.mergeForm.category,
        relation_tag: this.mergeForm.relation_tag,
        lives_in_house: this.mergeForm.lives_in_house,
      })
      .subscribe({
        next: () => {
          this.visible.set(false);
          this.merged.emit();
          this.toast.add({
            severity: 'success',
            summary: 'Perfiles unificados',
            detail: 'Todos los vectores y miniaturas fueron consolidados en un solo perfil',
          });
        },
        error: () =>
          this.toast.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudieron unificar los perfiles',
          }),
      });
  }
}
