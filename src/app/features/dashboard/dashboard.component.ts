import { Component, OnInit, OnDestroy, signal, inject, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSliderModule } from '@angular/material/slider';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { BiosignalSimulatorService } from '../../core/services/biosignal-simulator.service';
import { SessionService } from '../../core/services/session.service';
import { AuthService } from '../../core/services/auth.service';
import { BioSignalSnapshot, EffortLevel } from '../../core/models/biosignal.models';

Chart.register(...registerables);

const MAX_POINTS = 120;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatIconModule, MatButtonModule, MatSliderModule,
    MatSelectModule, MatFormFieldModule, MatInputModule,
    MatSnackBarModule, MatTooltipModule, MatDialogModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('effortChart') effortChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('hrChart') hrChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('bandChart') bandChartRef!: ElementRef<HTMLCanvasElement>;

  private destroy$ = new Subject<void>();
  private effortChart?: Chart;
  private hrChart?: Chart;
  private bandChart?: Chart;

  simulator = inject(BiosignalSimulatorService);
  session = inject(SessionService);
  auth = inject(AuthService);
  private snackBar = inject(MatSnackBar);
  private fb = inject(FormBuilder);

  // Signals for live metrics
  effortIndex = signal(0);
  effortLevel = signal<EffortLevel>('low');
  heartRate = signal(0);
  hrv = signal(0);
  pupilDiam = signal(0);
  pupilPDI = signal(0);
  alphaPow = signal(0);
  betaPow = signal(0);
  thetaPow = signal(0);
  cogLoad = signal(0);
  speechIntel = signal(0);
  snrDb = signal(20);
  sampleRate = signal(0);
  private sampleCounter = 0;
  private sampleTimer = 0;

  // Session form
  sessionForm = this.fb.nonNullable.group({
    participant: ['P001'],
    condition: ['Quiet'],
    notes: [''],
  });

  // Chart data buffers
  private effortBuf: number[] = [];
  private hrBuf: number[] = [];
  private timeBuf: string[] = [];
  private chartUpdateCounter = 0;

  conditions = ['Quiet', 'Babble Noise', 'White Noise', 'Competing Speech', 'Reverberant', 'Custom'];
  effortLevels: EffortLevel[] = ['low', 'moderate', 'high'];

  get isRecording() { return this.session.isRecording(); }
  get elapsed() { return this.session.formatElapsed(this.session.elapsed()); }
  get bufferCount() { return this.session.bufferCount(); }
  get user() { return this.auth.currentUser(); }

  get effortColor(): string {
    const lvl = this.effortLevel();
    return lvl === 'low' ? '#00ff88' : lvl === 'moderate' ? '#ffd60a' : '#ff3c5f';
  }

  get effortGradient(): string {
    return this.effortLevel() === 'low'
      ? 'linear-gradient(90deg,#00cc66,#00ff88)'
      : this.effortLevel() === 'moderate'
      ? 'linear-gradient(90deg,#cc8800,#ffd60a)'
      : 'linear-gradient(90deg,#cc1133,#ff3c5f)';
  }

  ngOnInit(): void {
    this.sampleTimer = window.setInterval(() => {
      this.sampleRate.set(this.sampleCounter);
      this.sampleCounter = 0;
    }, 1000);
  }

  ngAfterViewInit(): void {
    this.initCharts();
    // Start streaming after view init
    this.simulator.snapshot$.pipe(takeUntil(this.destroy$)).subscribe(snap => this.onSnapshot(snap));
  }

  private initCharts(): void {
    const gridColor = 'rgba(0,212,255,0.06)';
    const tickColor = 'rgba(226,234,255,0.35)';

    // ── Effort timeline chart ──
    this.effortChart = new Chart(this.effortChartRef.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Índice de Esforço',
          data: [],
          borderColor: '#00d4ff',
          backgroundColor: 'rgba(0,212,255,0.07)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        scales: {
          x: { ticks: { color: tickColor, maxTicksLimit: 6, font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: gridColor } },
          y: { min: 0, max: 100, ticks: { color: tickColor, font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: gridColor } }
        },
        plugins: { legend: { display: false } }
      }
    } as ChartConfiguration);

    // ── Heart rate chart ──
    this.hrChart = new Chart(this.hrChartRef.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'FC (bpm)',
          data: [],
          borderColor: '#ff3c5f',
          backgroundColor: 'rgba(255,60,95,0.07)',
          borderWidth: 2,
          fill: true,
          tension: 0.3,
          pointRadius: 0,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        scales: {
          x: { ticks: { color: tickColor, maxTicksLimit: 5, font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: gridColor } },
          y: { min: 50, max: 110, ticks: { color: tickColor, font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: gridColor } }
        },
        plugins: { legend: { display: false } }
      }
    } as ChartConfiguration);

    // ── EEG Band power chart ──
    this.bandChart = new Chart(this.bandChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: ['Delta', 'Theta', 'Alpha', 'Beta', 'Gamma'],
        datasets: [{
          label: 'Potência (µV²)',
          data: [0, 0, 0, 0, 0],
          backgroundColor: [
            'rgba(123,47,255,0.7)', 'rgba(0,102,255,0.7)',
            'rgba(0,212,255,0.7)', 'rgba(0,255,136,0.7)', 'rgba(255,214,10,0.7)'
          ],
          borderColor: ['#7b2fff','#0066ff','#00d4ff','#00ff88','#ffd60a'],
          borderWidth: 1,
          borderRadius: 4,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 300 },
        scales: {
          x: { ticks: { color: tickColor, font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: gridColor } },
          y: { ticks: { color: tickColor, font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: gridColor } }
        },
        plugins: { legend: { display: false } }
      }
    } as ChartConfiguration);
  }

  private onSnapshot(snap: BioSignalSnapshot): void {
    this.sampleCounter++;
    this.effortIndex.set(snap.auditoryEffort.effortIndex);
    this.effortLevel.set(snap.auditoryEffort.effortLevel);
    this.heartRate.set(snap.heartRate.bpm);
    this.hrv.set(snap.heartRate.hrv);
    this.pupilDiam.set(snap.pupillometry.meanDiameter);
    this.pupilPDI.set(snap.pupillometry.pupilDilationIndex);
    this.alphaPow.set(snap.eeg.alpha);
    this.betaPow.set(snap.eeg.beta);
    this.thetaPow.set(snap.eeg.theta);
    this.cogLoad.set(snap.auditoryEffort.cognitiveLoad);
    this.speechIntel.set(snap.auditoryEffort.speechIntelligibility);

    // Update charts at ~10Hz
    this.chartUpdateCounter++;
    if (this.chartUpdateCounter % 5 !== 0) return;

    const label = new Date(snap.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    this.pushToChart(this.effortChart!, snap.auditoryEffort.effortIndex, label, this.effortBuf, this.timeBuf);
    this.pushToChart(this.hrChart!, snap.heartRate.bpm, label, this.hrBuf, []);

    // Update band chart
    if (this.bandChart) {
      this.bandChart.data.datasets[0].data = [
        snap.eeg.delta, snap.eeg.theta, snap.eeg.alpha, snap.eeg.beta, snap.eeg.gamma
      ];
      this.bandChart.update('none');
    }
  }

  private pushToChart(chart: Chart, value: number, label: string, buf: number[], labelBuf: string[]): void {
    buf.push(value);
    if (labelBuf.length > 0) labelBuf.push(label);
    if (buf.length > MAX_POINTS) buf.shift();
    if (labelBuf.length > MAX_POINTS) labelBuf.shift();

    chart.data.datasets[0].data = [...buf];
    if (labelBuf.length > 0) chart.data.labels = [...labelBuf];
    chart.update('none');
  }

  startRecording(): void {
    const { participant, condition, notes } = this.sessionForm.getRawValue();
    this.session.startSession(participant, condition, notes);
    this.snackBar.open(`Sessão iniciada — ${participant} / ${condition}`, 'OK', { duration: 3000 });
  }

  stopRecording(): void {
    const sess = this.session.stopSession();
    if (sess) {
      this.snackBar.open(`Sessão finalizada — ${sess.snapshots.length} amostras`, 'OK', { duration: 4000 });
    }
  }

  setEffortLevel(level: EffortLevel): void {
    this.simulator.setEffortLevel(level);
  }

  onSNRChange(value: number): void {
    this.snrDb.set(value);
    this.simulator.setSNR(value);
  }

  ngOnDestroy(): void {
    clearInterval(this.sampleTimer);
    this.destroy$.next();
    this.destroy$.complete();
    this.effortChart?.destroy();
    this.hrChart?.destroy();
    this.bandChart?.destroy();
  }
}
