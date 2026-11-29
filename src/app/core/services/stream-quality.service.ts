import { Injectable, computed, signal } from '@angular/core';
import { StreamQuality } from '../models/nvr.models';

export interface StreamQualityOption {
  value: StreamQuality;
  label: string;
  shortLabel: string;
  description: string;
}

export const STREAM_QUALITY_OPTIONS: StreamQualityOption[] = [
  { value: 'auto', label: 'Auto', shortLabel: 'Auto', description: 'Adaptativo según red' },
  { value: 'low', label: 'Menor calidad', shortLabel: 'Baja', description: '240p · Fluidez máxima' },
  { value: 'sd', label: 'SD', shortLabel: 'SD', description: '360p · Bajo consumo' },
  { value: 'hd', label: 'HD', shortLabel: 'HD', description: '720p · Balanceado' },
  { value: 'fhd', label: 'FHD', shortLabel: 'FHD', description: '1080p · Máxima nitidez' },
];

const QUALITY_STORAGE_KEY = 'sentinel.stream_quality';
const ADAPTIVE_LADDER: Exclude<StreamQuality, 'auto'>[] = ['hd', 'sd', 'low'];

@Injectable({ providedIn: 'root' })
export class StreamQualityService {
  readonly options = STREAM_QUALITY_OPTIONS;
  readonly selectedQuality = signal<StreamQuality>(this.loadInitialQuality());
  private readonly adaptiveStepIndex = signal<number>(this.detectInitialAdaptiveStep());

  readonly effectiveQuality = computed<Exclude<StreamQuality, 'auto'>>(() => {
    const selected = this.selectedQuality();
    if (selected !== 'auto') {
      return selected;
    }
    return ADAPTIVE_LADDER[this.adaptiveStepIndex()] ?? 'sd';
  });

  readonly activeLabel = computed(() => {
    const selected = this.selectedQuality();
    if (selected === 'auto') {
      const resolved = this.effectiveQuality().toUpperCase();
      return `Auto (${resolved})`;
    }
    return this.options.find((o) => o.value === selected)?.label ?? selected.toUpperCase();
  });

  setQuality(quality: StreamQuality): void {
    this.selectedQuality.set(quality);
    if (quality === 'auto') {
      this.adaptiveStepIndex.set(this.detectInitialAdaptiveStep());
    }
    try {
      localStorage.setItem(QUALITY_STORAGE_KEY, quality);
    } catch {
      // Ignorar
    }
  }

  reportStreamDegradation(): void {
    if (this.selectedQuality() !== 'auto') return;
    this.adaptiveStepIndex.update((idx) => Math.min(ADAPTIVE_LADDER.length - 1, idx + 1));
  }

  private loadInitialQuality(): StreamQuality {
    try {
      const saved = localStorage.getItem(QUALITY_STORAGE_KEY) as StreamQuality | null;
      if (saved && STREAM_QUALITY_OPTIONS.some((o) => o.value === saved)) {
        return saved;
      }
    } catch {
      // Ignorar
    }
    return 'auto';
  }

  private detectInitialAdaptiveStep(): number {
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }) : undefined;
    const conn = nav?.connection;
    if (!conn) return 0; // HD por defecto
    if (conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g') {
      return 2; // low
    }
    if (conn.effectiveType === '3g') {
      return 1; // sd
    }
    return 0; // hd
  }
}
