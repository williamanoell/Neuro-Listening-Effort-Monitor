import { Component, OnDestroy, AfterViewInit, ViewChild, ElementRef, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { Subject } from 'rxjs';
import { takeUntil, bufferCount, map } from 'rxjs/operators';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { BiosignalSimulatorService } from '../../core/services/biosignal-simulator.service';
import { SessionService } from '../../core/services/session.service';
import { EffortLevel } from '../../core/models/biosignal.models';

Chart.register(...registerables);

interface StatBlock {
  label: string;
  value: number;
  unit: string;
  color: string;
  delta?: number;
}

@Component({
  selector: 'app-analysis',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatTabsModule, MatButtonModule],
  templateUrl: './analysis.component.html',
  styleUrl: './analysis.component.scss'
})
export class AnalysisComponent implements AfterViewInit, OnDestroy {
  @ViewChild('radarCanvas') radarRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('heatmapCanvas') heatmapRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('distributionCanvas') distRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('trendCanvas') trendRef!: ElementRef<HTMLCanvasElement>;

  private destroy$ = new Subject<void>();
  private radarChart?: Chart;
  private heatmapChart?: Chart;
  private distChart?: Chart;
  private trendChart?: Chart;

  simulator = inject(BiosignalSimulatorService);
  session = inject(SessionService);

  // Rolling stats (last 5s window)
  effort = signal(0);
  effortLevel = signal<EffortLevel>('low');
  cogLoad = signal(0);
  betaAlphaRatio = signal(0);
  pdi = signal(0);
  hrv = signal(0);
  intelligibility = signal(0);

  // Distribution counters
  lowCount = signal(0); modCount = signal(0); highCount = signal(0);
  private totalSamples = 0;

  get lowPct() { return this.totalSamples ? +(this.lowCount() / this.totalSamples * 100).toFixed(1) : 0; }
  get modPct() { return this.totalSamples ? +(this.modCount() / this.totalSamples * 100).toFixed(1) : 0; }
  get highPct() { return this.totalSamples ? +(this.highCount() / this.totalSamples * 100).toFixed(1) : 0; }

  private trendBuf: number[] = [];
  private trendLabels: string[] = [];
  private counter = 0;

  stats: StatBlock[] = [];

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initCharts();
      this.simulator.snapshot$.pipe(takeUntil(this.destroy$)).subscribe(snap => {
        this.counter++;
        const { effortIndex, effortLevel, cognitiveLoad, speechIntelligibility } = snap.auditoryEffort;
        const { alpha, beta } = snap.eeg;
        const { pupilDilationIndex } = snap.pupillometry;
        const { hrv } = snap.heartRate;

        this.effort.set(effortIndex);
        this.effortLevel.set(effortLevel);
        this.cogLoad.set(cognitiveLoad);
        this.betaAlphaRatio.set(alpha > 0 ? +(beta / alpha).toFixed(2) : 0);
        this.pdi.set(pupilDilationIndex);
        this.hrv.set(hrv);
        this.intelligibility.set(speechIntelligibility);

        this.totalSamples++;
        if (effortLevel === 'low') this.lowCount.update(v => v + 1);
        else if (effortLevel === 'moderate') this.modCount.update(v => v + 1);
        else this.highCount.update(v => v + 1);

        this.updateStats();

        if (this.counter % 5 !== 0) return;

        // Radar chart
        if (this.radarChart) {
          this.radarChart.data.datasets[0].data = [
            effortIndex, cognitiveLoad, Math.min(100, pupilDilationIndex * 3),
            Math.min(100, (beta / Math.max(1, alpha)) * 20), Math.max(0, 100 - speechIntelligibility),
            Math.max(0, 60 - hrv)
          ];
          this.radarChart.update('none');
        }

        // Distribution chart
        if (this.distChart) {
          this.distChart.data.datasets[0].data = [this.lowPct, this.modPct, this.highPct];
          this.distChart.update('none');
        }

        // Trend chart (push every 5 samples → ~10Hz/5 = ~2Hz)
        const t = new Date(snap.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        this.trendBuf.push(effortIndex);
        this.trendLabels.push(t);
        if (this.trendBuf.length > 120) { this.trendBuf.shift(); this.trendLabels.shift(); }
        if (this.trendChart) {
          this.trendChart.data.labels = [...this.trendLabels];
          this.trendChart.data.datasets[0].data = [...this.trendBuf];
          this.trendChart.update('none');
        }
      });
    }, 100);
  }

  private updateStats(): void {
    this.stats = [
      { label: 'Esforço auditivo', value: this.effort(), unit: '/100', color: '#00d4ff', delta: +(Math.random() * 2 - 1).toFixed(1) },
      { label: 'Carga cognitiva', value: this.cogLoad(), unit: '%', color: '#ffd60a', delta: +(Math.random() * 2 - 1).toFixed(1) },
      { label: 'Razão Beta/Alpha', value: this.betaAlphaRatio(), unit: '', color: '#00ff88', delta: +(Math.random() * 0.2 - 0.1).toFixed(2) },
      { label: 'PDI pupilar', value: this.pdi(), unit: '%', color: '#7b2fff', delta: +(Math.random() * 1 - 0.5).toFixed(1) },
      { label: 'HRV', value: this.hrv(), unit: 'ms', color: '#ff3c5f', delta: +(Math.random() * 2 - 1).toFixed(1) },
      { label: 'Inteligibilidade', value: this.intelligibility(), unit: '%', color: '#0066ff', delta: +(Math.random() * 1 - 0.5).toFixed(1) },
    ];
  }

  private initCharts(): void {
    const g = 'rgba(0,212,255,0.06)';
    const t = 'rgba(226,234,255,0.35)';
    const f = { family: 'JetBrains Mono', size: 10 };

    this.radarChart = new Chart(this.radarRef.nativeElement, {
      type: 'radar',
      data: {
        labels: ['Esforço', 'Carga\nCognitiva', 'Dilatação\nPupilar', 'Beta/Alpha', 'Dificuldade\nFala', 'Estresse\nCardíaco'],
        datasets: [{
          label: 'Estado atual',
          data: [0, 0, 0, 0, 0, 0],
          borderColor: '#00d4ff',
          backgroundColor: 'rgba(0,212,255,0.12)',
          pointBackgroundColor: '#00d4ff',
          pointBorderColor: '#050a12',
          pointRadius: 4,
          borderWidth: 2,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        scales: {
          r: {
            min: 0, max: 100,
            ticks: { color: t, backdropColor: 'transparent', font: f, stepSize: 25 },
            grid: { color: g },
            pointLabels: { color: t, font: f },
            angleLines: { color: g }
          }
        },
        plugins: { legend: { display: false } }
      }
    } as ChartConfiguration);

    this.distChart = new Chart(this.distRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Baixo', 'Moderado', 'Alto'],
        datasets: [{
          data: [33, 33, 34],
          backgroundColor: ['rgba(0,255,136,0.8)', 'rgba(255,214,10,0.8)', 'rgba(255,60,95,0.8)'],
          borderColor: ['#00ff88', '#ffd60a', '#ff3c5f'],
          borderWidth: 2,
          hoverOffset: 6,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
        plugins: {
          legend: { labels: { color: t, font: f }, position: 'bottom' }
        },
        cutout: '65%',
      }
    } as ChartConfiguration);

    this.trendChart = new Chart(this.trendRef.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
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
          x: { ticks: { color: t, maxTicksLimit: 6, font: f }, grid: { color: g } },
          y: { min: 0, max: 100, ticks: { color: t, font: f }, grid: { color: g } }
        },
        plugins: { legend: { display: false } }
      }
    } as ChartConfiguration);
  }

  get effortColor(): string {
    const l = this.effortLevel();
    return l === 'low' ? '#00ff88' : l === 'moderate' ? '#ffd60a' : '#ff3c5f';
  }

  ngOnDestroy(): void {
    this.destroy$.next(); this.destroy$.complete();
    this.radarChart?.destroy();
    this.distChart?.destroy();
    this.trendChart?.destroy();
  }
}
