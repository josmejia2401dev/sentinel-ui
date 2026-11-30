import { Component, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SliderModule } from 'primeng/slider';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { CameraConfig } from '../../../../core/models/nvr.models';

export interface AnimalClassOption {
  id: number;
  label: string;
}

const DEFAULT_ANIMAL_CLASS_IDS = [15, 16];

@Component({
  selector: 'app-camera-detection-tab',
  standalone: true,
  imports: [DecimalPipe, FormsModule, SliderModule, InputNumberModule, ToggleSwitchModule],
  templateUrl: './camera-detection-tab.component.html',
  styleUrl: './camera-detection-tab.component.css',
})
export class CameraDetectionTabComponent {
  readonly camera = input.required<CameraConfig>();

  readonly animalOptions: AnimalClassOption[] = [
    { id: 16, label: 'Perro' },
    { id: 15, label: 'Gato' },
    { id: 14, label: 'Ave' },
    { id: 17, label: 'Caballo' },
    { id: 19, label: 'Vaca' },
    { id: 18, label: 'Oveja' },
  ];

  private get animalIdSet(): Set<number> {
    return new Set(this.animalOptions.map((a) => a.id));
  }

  get detectAnimals(): boolean {
    const classes = this.camera().detection.classes || [];
    return classes.some((id) => this.animalIdSet.has(id));
  }

  set detectAnimals(enabled: boolean) {
    const det = this.camera().detection;
    const current = Array.isArray(det.classes) ? det.classes : [0];
    const nonAnimals = current.filter((id) => !this.animalIdSet.has(id));
    if (!nonAnimals.includes(0)) {
      nonAnimals.unshift(0);
    }

    if (enabled) {
      const existingAnimals = current.filter((id) => this.animalIdSet.has(id));
      const nextAnimals =
        existingAnimals.length > 0 ? existingAnimals : DEFAULT_ANIMAL_CLASS_IDS;
      det.classes = Array.from(new Set([...nonAnimals, ...nextAnimals]));
    } else {
      det.classes = nonAnimals;
      det.track_animals = false;
    }
  }

  get trackAnimals(): boolean {
    return Boolean(this.camera().detection.track_animals);
  }

  set trackAnimals(value: boolean) {
    this.camera().detection.track_animals = Boolean(value);
  }

  isAnimalSelected(classId: number): boolean {
    return (this.camera().detection.classes || []).includes(classId);
  }

  toggleAnimalClass(classId: number): void {
    const det = this.camera().detection;
    const current = Array.isArray(det.classes) ? [...det.classes] : [0];
    if (!current.includes(0)) {
      current.unshift(0);
    }

    if (current.includes(classId)) {
      det.classes = current.filter((id) => id !== classId);
      if (!this.detectAnimals) {
        det.track_animals = false;
      }
    } else {
      det.classes = Array.from(new Set([...current, classId]));
    }
  }
}