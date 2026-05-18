import { Injectable, signal, computed } from '@angular/core';
import { BiosignalSimulatorService } from './biosignal-simulator.service';
import { SessionRecord, BioSignalSnapshot, SessionSummary } from '../models/biosignal.models';
import { Subscription } from 'rxjs';
import { bufferTime, filter } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private _sessions = signal<SessionRecord[]>(this.loadSessions());
  private _currentSession = signal<SessionRecord | null>(null);
  private _elapsed = signal(0);
  private _bufferCount = signal(0);

  readonly sessions = this._sessions.asReadonly();
  readonly currentSession = this._currentSession.asReadonly();
  readonly elapsed = this._elapsed.asReadonly();
  readonly bufferCount = this._bufferCount.asReadonly();
  readonly isRecording = computed(() => this._currentSession() !== null);

  private timerInterval: any;
  private dataSub?: Subscription;

  constructor(private simulator: BiosignalSimulatorService) {}

  startSession(participant: string, condition: string, notes?: string): string {
    const id = `session_${Date.now()}`;
    const session: SessionRecord = {
      id,
      participantId: participant,
      startTime: new Date(),
      condition,
      notes,
      snapshots: [],
    };

    this._currentSession.set(session);
    this._elapsed.set(0);
    this._bufferCount.set(0);
    this.simulator.start();

    this.timerInterval = setInterval(() => {
      this._elapsed.update(v => v + 1);
    }, 1000);

    // Buffer data at 5Hz (every 200ms) to avoid storing too much
    this.dataSub = this.simulator.snapshot$.pipe(
      bufferTime(200),
      filter(buf => buf.length > 0)
    ).subscribe(buf => {
      const snap = buf[buf.length - 1]; // store last sample per window
      const cs = this._currentSession();
      if (cs && cs.snapshots.length < 10000) {
        cs.snapshots.push(snap);
        this._bufferCount.set(cs.snapshots.length);
      }
    });

    return id;
  }

  stopSession(): SessionRecord | null {
    const cs = this._currentSession();
    if (!cs) return null;

    clearInterval(this.timerInterval);
    this.dataSub?.unsubscribe();
    this.simulator.stop();

    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - cs.startTime.getTime()) / 1000);
    cs.endTime = endTime;
    cs.duration = duration;
    cs.summary = this.computeSummary(cs.snapshots);

    const sessions = [...this._sessions(), cs];
    this._sessions.set(sessions);
    this.persistSessions(sessions);
    this._currentSession.set(null);
    return cs;
  }

  deleteSession(id: string): void {
    const updated = this._sessions().filter(s => s.id !== id);
    this._sessions.set(updated);
    this.persistSessions(updated);
  }

  formatElapsed(seconds: number): string {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  private computeSummary(snapshots: BioSignalSnapshot[]): SessionSummary {
    if (!snapshots.length) {
      return {
        meanEffortIndex: 0, maxEffortIndex: 0, minEffortIndex: 0,
        dominantBand: 'alpha', meanPupilDiameter: 0, meanHeartRate: 0,
        effortDistribution: { low: 0, moderate: 0, high: 0 }
      };
    }
    const efforts = snapshots.map(s => s.auditoryEffort.effortIndex);
    const mean = efforts.reduce((a, b) => a + b, 0) / efforts.length;
    const dist = { low: 0, moderate: 0, high: 0 };
    snapshots.forEach(s => dist[s.auditoryEffort.effortLevel]++);
    const total = snapshots.length;

    return {
      meanEffortIndex: +mean.toFixed(1),
      maxEffortIndex: +Math.max(...efforts).toFixed(1),
      minEffortIndex: +Math.min(...efforts).toFixed(1),
      dominantBand: 'beta',
      meanPupilDiameter: +(snapshots.reduce((a, s) => a + s.pupillometry.meanDiameter, 0) / total).toFixed(2),
      meanHeartRate: +(snapshots.reduce((a, s) => a + s.heartRate.bpm, 0) / total).toFixed(1),
      effortDistribution: {
        low: +(dist.low / total * 100).toFixed(1),
        moderate: +(dist.moderate / total * 100).toFixed(1),
        high: +(dist.high / total * 100).toFixed(1),
      }
    };
  }

  private persistSessions(sessions: SessionRecord[]): void {
    try {
      const lite = sessions.map(s => ({ ...s, snapshots: s.snapshots.slice(-100) }));
      localStorage.setItem('neuro_sessions', JSON.stringify(lite));
    } catch { /* quota exceeded */ }
  }

  private loadSessions(): SessionRecord[] {
    try {
      const raw = localStorage.getItem('neuro_sessions');
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }
}
