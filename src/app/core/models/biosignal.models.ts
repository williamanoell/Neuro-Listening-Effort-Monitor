export interface EEGSample {
  timestamp: number;
  channels: { [channel: string]: number };
  alpha: number;
  beta: number;
  theta: number;
  delta: number;
  gamma: number;
}

export interface PupillometrySample {
  timestamp: number;
  leftDiameter: number;
  rightDiameter: number;
  meanDiameter: number;
  baselineDiameter: number;
  pupilDilationIndex: number;
}

export interface HeartRateSample {
  timestamp: number;
  bpm: number;
  hrv: number;
  rrInterval: number;
}

export interface AuditoryEffortMetrics {
  timestamp: number;
  effortIndex: number;
  effortLevel: EffortLevel;
  cognitiveLoad: number;
  snr: number;
  speechIntelligibility: number;
}

export type EffortLevel = 'low' | 'moderate' | 'high';

export interface BioSignalSnapshot {
  timestamp: number;
  eeg: EEGSample;
  pupillometry: PupillometrySample;
  heartRate: HeartRateSample;
  auditoryEffort: AuditoryEffortMetrics;
}

export interface SessionRecord {
  id: string;
  participantId: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  condition: string;
  notes?: string;
  snapshots: BioSignalSnapshot[];
  summary?: SessionSummary;
}

export interface SessionSummary {
  meanEffortIndex: number;
  maxEffortIndex: number;
  minEffortIndex: number;
  dominantBand: EEGBand;
  meanPupilDiameter: number;
  meanHeartRate: number;
  effortDistribution: { low: number; moderate: number; high: number };
}

export type EEGBand = 'alpha' | 'beta' | 'theta' | 'delta' | 'gamma';

export const EEG_CHANNELS = ['Fp1', 'Fp2', 'F3', 'F4', 'C3', 'C4', 'P3', 'P4'] as const;
export type EEGChannel = typeof EEG_CHANNELS[number];

export interface ChartDataPoint {
  x: number;
  y: number;
}
