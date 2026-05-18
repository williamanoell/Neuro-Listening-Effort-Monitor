import { Injectable, signal, OnDestroy } from '@angular/core';
import { Observable, Subject, interval, BehaviorSubject } from 'rxjs';
import { map, takeUntil, share } from 'rxjs/operators';
import {
  EEGSample, PupillometrySample, HeartRateSample,
  AuditoryEffortMetrics, BioSignalSnapshot, EffortLevel,
  EEG_CHANNELS
} from '../models/biosignal.models';

@Injectable({ providedIn: 'root' })
export class BiosignalSimulatorService implements OnDestroy {
  private destroy$ = new Subject<void>();
  private _isRunning = signal(false);
  private _effortLevel = new BehaviorSubject<EffortLevel>('low');

  readonly isRunning = this._isRunning.asReadonly();

  // Shared streams at 50Hz
  private stream$ = new BehaviorSubject<BioSignalSnapshot | null>(null);
  private intervalSub: any;

  // Internal physiological state
  private phase = 0;
  private effortPhase = 0;
  private baselineHR = 68;
  private baselinePupil = 3.8;
  private snrCurrent = 20;
  private effortDrift = 0;

  readonly snapshot$: Observable<BioSignalSnapshot> = this.stream$.pipe(
    map(v => v!),
    share()
  );

  start(): void {
    if (this._isRunning()) return;
    this._isRunning.set(true);
    this.intervalSub = setInterval(() => this.tick(), 20); // 50Hz
  }

  stop(): void {
    if (!this._isRunning()) return;
    this._isRunning.set(false);
    clearInterval(this.intervalSub);
  }

  setEffortLevel(level: EffortLevel): void {
    this._effortLevel.next(level);
  }

  setSNR(snr: number): void {
    this.snrCurrent = snr;
  }

  private tick(): void {
    this.phase += 0.02;
    this.effortPhase += 0.005;

    const t = Date.now();
    const effort = this._effortLevel.getValue();
    const effortFactor = effort === 'low' ? 0.2 : effort === 'moderate' ? 0.5 : 0.85;

    this.effortDrift = effortFactor + 0.05 * Math.sin(this.effortPhase);

    const snapshot: BioSignalSnapshot = {
      timestamp: t,
      eeg: this.generateEEG(t, effortFactor),
      pupillometry: this.generatePupillometry(t, effortFactor),
      heartRate: this.generateHeartRate(t, effortFactor),
      auditoryEffort: this.generateEffortMetrics(t, effortFactor),
    };
    this.stream$.next(snapshot);
  }

  private generateEEG(t: number, effortFactor: number): EEGSample {
    const p = this.phase;
    const noise = () => (Math.random() - 0.5) * 0.4;

    // Higher cognitive effort → higher beta/theta, lower alpha
    const alphaPow = 18 - effortFactor * 12 + 4 * Math.sin(p * 1.2) + noise();
    const betaPow  = 8  + effortFactor * 22 + 3 * Math.sin(p * 3.1) + noise();
    const thetaPow = 5  + effortFactor * 14 + 2 * Math.sin(p * 0.8) + noise();
    const deltaPow = 12 - effortFactor * 4  + 3 * Math.sin(p * 0.3) + noise();
    const gammaPow = 3  + effortFactor * 8  + 1 * Math.sin(p * 7.2) + noise();

    const channels: { [k: string]: number } = {};
    EEG_CHANNELS.forEach((ch, i) => {
      const phase_offset = (i * Math.PI) / 4;
      channels[ch] =
        alphaPow * 0.3 * Math.sin(p * 10 + phase_offset) +
        betaPow  * 0.15 * Math.sin(p * 25 + phase_offset) +
        thetaPow * 0.2  * Math.sin(p * 6  + phase_offset) +
        deltaPow * 0.1  * Math.sin(p * 2  + phase_offset) +
        (Math.random() - 0.5) * 8;
    });

    return { timestamp: t, channels, alpha: alphaPow, beta: betaPow, theta: thetaPow, delta: deltaPow, gamma: gammaPow };
  }

  private generatePupillometry(t: number, effortFactor: number): PupillometrySample {
    const baseline = this.baselinePupil;
    const dilation = effortFactor * 1.8 + 0.2 * Math.sin(this.phase * 0.5);
    const noise = (Math.random() - 0.5) * 0.08;

    const mean = baseline + dilation + noise;
    const leftD  = mean + (Math.random() - 0.5) * 0.1;
    const rightD = mean + (Math.random() - 0.5) * 0.1;
    const pdi = ((mean - baseline) / baseline) * 100;

    return {
      timestamp: t,
      leftDiameter: +leftD.toFixed(2),
      rightDiameter: +rightD.toFixed(2),
      meanDiameter: +mean.toFixed(2),
      baselineDiameter: baseline,
      pupilDilationIndex: +pdi.toFixed(1),
    };
  }

  private generateHeartRate(t: number, effortFactor: number): HeartRateSample {
    const bpm = this.baselineHR + effortFactor * 18 + 2 * Math.sin(this.phase * 0.4) + (Math.random() - 0.5) * 1.5;
    const hrv = 45 - effortFactor * 25 + 5 * Math.sin(this.phase * 0.2) + (Math.random() - 0.5) * 3;
    const rr = 60000 / bpm;

    return {
      timestamp: t,
      bpm: +bpm.toFixed(1),
      hrv: Math.max(5, +hrv.toFixed(1)),
      rrInterval: +rr.toFixed(0),
    };
  }

  private generateEffortMetrics(t: number, effortFactor: number): AuditoryEffortMetrics {
    const effortIndex = effortFactor * 85 + 5 + (Math.random() - 0.5) * 8;
    const cognitiveLoad = effortFactor * 90 + 3 + (Math.random() - 0.5) * 6;
    const intelligibility = Math.max(20, 95 - effortFactor * 60 + (Math.random() - 0.5) * 5);
    const effortLevel: EffortLevel = effortIndex < 35 ? 'low' : effortIndex < 65 ? 'moderate' : 'high';

    return {
      timestamp: t,
      effortIndex: +effortIndex.toFixed(1),
      effortLevel,
      cognitiveLoad: +cognitiveLoad.toFixed(1),
      snr: this.snrCurrent,
      speechIntelligibility: +intelligibility.toFixed(1),
    };
  }

  ngOnDestroy(): void {
    this.stop();
    this.destroy$.next();
    this.destroy$.complete();
  }
}
