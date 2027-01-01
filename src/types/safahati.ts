export type QualityPreset = 'original' | 'high' | 'balanced' | 'small';

export type MaxDimensionOption = 0 | 2400 | 2000 | 1600 | 1200 | 900;

export interface SafahatiPage {
  id: string;
  kind: 'image' | 'blank';
  title: string;
  rotation: 0 | 90 | 180 | 270;
  originalSizeBytes: number;
  width: number;
  height: number;
  dataUrl?: string;
  mimeType?: string;
  estimatedCompressedBytes?: number;
}

export interface SafahatiSettings {
  fileName: string;
  preset: QualityPreset;
  qualityPercent: number; // 30 to 100
  maxDimension: MaxDimensionOption; // 0 = original (no resize)
}

export interface QualityPresetConfig {
  id: QualityPreset;
  qualityPercent: number;
  maxDimension: MaxDimensionOption;
}

export const QUALITY_PRESETS: Record<QualityPreset, QualityPresetConfig> = {
  original: { id: 'original', qualityPercent: 95, maxDimension: 0 },
  high: { id: 'high', qualityPercent: 85, maxDimension: 2000 },
  balanced: { id: 'balanced', qualityPercent: 72, maxDimension: 1600 },
  small: { id: 'small', qualityPercent: 52, maxDimension: 1200 },
};
