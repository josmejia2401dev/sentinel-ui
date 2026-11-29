import { Component, effect, inject, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { ProfileService } from '../../../../core/services/profile.service';
import { FaceCategory } from '../../../../core/models/nvr.models';

@Component({
  selector: 'app-profile-enroll-dialog',
  standalone: true,
  imports: [
    FormsModule,
    DialogModule,
    InputTextModule,
    SelectModule,
    ToggleSwitchModule,
    ButtonModule,
  ],
  templateUrl: './profile-enroll-dialog.component.html',
  styleUrl: './profile-enroll-dialog.component.css',
})
export class ProfileEnrollDialogComponent {
  private readonly profileService = inject(ProfileService);
  private readonly toast = inject(MessageService);

  readonly visible = model<boolean>(false);
  readonly categoryOptions = input.required<{ label: string; value: string }[]>();
  readonly relationOptions = input.required<string[]>();

  readonly profileCreated = output<void>();

  readonly enrolling = signal<boolean>(false);
  enrollFiles: File[] = [];
  readonly enrollPreviews = signal<string[]>([]);

  enrollForm = {
    name: '',
    category: 'household' as FaceCategory,
    lives_in_house: true,
    relation_tag: 'Residente',
    notes: '',
    auto_learn: true,
  };

  constructor() {
    effect(() => {
      if (this.visible()) {
        this.resetForm();
      }
    });
  }

  private resetForm(): void {
    this.enrollForm = {
      name: '',
      category: 'household',
      lives_in_house: true,
      relation_tag: 'Residente',
      notes: '',
      auto_learn: true,
    };
    this.enrollFiles = [];
    this.enrollPreviews.set([]);
  }

  onCategoryChange(cat: FaceCategory): void {
    if (cat === 'household') {
      this.enrollForm.lives_in_house = true;
      this.enrollForm.relation_tag = 'Residente';
    } else if (cat === 'dangerous') {
      this.enrollForm.lives_in_house = false;
      this.enrollForm.relation_tag = 'Sospechoso';
    } else if (cat === 'known') {
      this.enrollForm.lives_in_house = false;
      this.enrollForm.relation_tag = 'Familiar';
    }
  }

  onFilesSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const selected = inputEl.files ? Array.from(inputEl.files) : [];
    this.enrollFiles = selected;
    this.enrollPreviews.set(selected.map((file) => URL.createObjectURL(file)));
  }

  submit(keepOpenForNext: boolean): void {
    if (!this.enrollForm.name.trim() || this.enrollFiles.length === 0) return;
    this.enrolling.set(true);

    this.profileService
      .createProfileWithPhotos({
        name: this.enrollForm.name.trim(),
        category: this.enrollForm.category,
        lives_in_house: this.enrollForm.lives_in_house,
        relation_tag: this.enrollForm.relation_tag,
        notes: this.enrollForm.notes,
        auto_learn: this.enrollForm.auto_learn,
        files: this.enrollFiles,
      })
      .subscribe({
        next: (res) => {
          this.enrolling.set(false);
          this.profileCreated.emit();
          const warnMsg =
            res.errors && res.errors.length > 0 ? ` (${res.errors.length} foto(s) omitidas)` : '';
          this.toast.add({
            severity: 'success',
            summary: 'Perfil registrado',
            detail: `"${res.profile.name}" creado con ${res.added} muestra(s) facial(es)${warnMsg}`,
          });

          if (keepOpenForNext) {
            this.resetForm();
          } else {
            this.visible.set(false);
            this.resetForm();
          }
        },
        error: (err) => {
          this.enrolling.set(false);
          this.toast.add({
            severity: 'error',
            summary: 'No se pudo registrar',
            detail: err.error?.detail || 'Verifica que las fotos muestren el rostro con claridad',
          });
        },
      });
  }
}
