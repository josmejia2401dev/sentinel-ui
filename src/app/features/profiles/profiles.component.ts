import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabsModule } from 'primeng/tabs';
import { ButtonModule } from 'primeng/button';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ProfileService } from '../../core/services/profile.service';
import { Profile } from '../../core/models/nvr.models';
import { ProfileCardComponent } from './components/profile-card/profile-card.component';
import { ProfileEnrollDialogComponent } from './components/profile-enroll-dialog/profile-enroll-dialog.component';
import { ProfileEditDialogComponent } from './components/profile-edit-dialog/profile-edit-dialog.component';
import { ProfileMergeDialogComponent } from './components/profile-merge-dialog/profile-merge-dialog.component';

@Component({
  selector: 'app-profiles',
  standalone: true,
  imports: [
    CommonModule,
    TabsModule,
    ButtonModule,
    ProfileCardComponent,
    ProfileEnrollDialogComponent,
    ProfileEditDialogComponent,
    ProfileMergeDialogComponent,
  ],
  templateUrl: './profiles.component.html',
  styleUrl: './profiles.component.css',
})
export class ProfilesComponent implements OnInit {
  private readonly ps = inject(ProfileService);
  private readonly toast = inject(MessageService);
  private readonly confirm = inject(ConfirmationService);

  readonly profiles = signal<Profile[]>([]);
  readonly selectedIds = signal<string[]>([]);

  readonly showEnroll = signal<boolean>(false);
  readonly showEdit = signal<boolean>(false);
  readonly editing = signal<Profile | null>(null);
  readonly showMerge = signal<boolean>(false);

  readonly categoryOptions = [
    { label: 'Casa / Residente', value: 'household' },
    { label: 'Conocido / Frecuente', value: 'known' },
    { label: 'Desconocido (Por clasificar)', value: 'unidentified' },
    { label: 'Peligroso / Alerta', value: 'dangerous' },
  ];

  readonly relationOptions = [
    'Residente',
    'Familiar',
    'Vecino',
    'Empleado / Servicio',
    'Repartidor',
    'Visitante',
    'Sospechoso',
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.ps.getProfiles().subscribe({
      next: (res) => this.profiles.set(res.profiles),
      error: () =>
        this.toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudieron cargar los perfiles',
        }),
    });
  }

  getFiltered(cat: string): Profile[] {
    return this.profiles().filter((p) => p.category === cat);
  }

  isSelected(id: string): boolean {
    return this.selectedIds().includes(id);
  }

  toggleSelect(id: string, checked: boolean): void {
    if (checked) {
      this.selectedIds.update((ids) => (ids.includes(id) ? ids : [...ids, id]));
    } else {
      this.selectedIds.update((ids) => ids.filter((item) => item !== id));
    }
  }

  clearSelection(): void {
    this.selectedIds.set([]);
  }

  openEdit(p: Profile): void {
    this.editing.set(p);
    this.showEdit.set(true);
  }

  onMerged(): void {
    this.clearSelection();
    this.load();
  }

  confirmDelete(p: Profile): void {
    this.confirm.confirm({
      message: `¿Eliminar el perfil "${p.name}" y todas sus muestras faciales?`,
      header: 'Eliminar Perfil',
      icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.ps.deleteProfile(p.id).subscribe(() => {
          this.selectedIds.update((ids) => ids.filter((id) => id !== p.id));
          this.load();
          this.toast.add({ severity: 'info', summary: 'Perfil eliminado' });
        });
      },
    });
  }
}
