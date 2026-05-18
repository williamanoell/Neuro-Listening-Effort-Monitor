import { Component, OnDestroy, AfterViewInit, ViewChild, ElementRef, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { BiosignalSimulatorService } from '../../core/services/biosignal-simulator.service';

Chart.register(...registerables);

@Component({
  selector: 'app-pupillometry',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatTabsModule],
  templateUrl: './pupillometry.component.html',
  styleUrl: './pupillometry.component.scss'
})
export class PupillometryComponent implements AfterViewInit, OnDestroy {
  @ViewChild('timelineCanvas') timelineRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pdiCanvas') pdiRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('correlationCanvas') corrRef!: ElementRef<HTMLCanvasElement>;

  private destroy$ = new Subject<void>();
  private timelineChart?: Chart;
  private pdiChart?: Chart;
  private corrChart?: Chart;

  simulator = inject(BiosignalSimulatorService);

  leftDiam = signal(0);
  rightDiam = signal(0);
  meanDiam = signal(0);
  pdi = signal(0);
  baseline = signal(3.8);

  private timeBuf: string[] = [];
  private leftBuf: number[] = [];
  private rightBuf: number[] = [];
  private meanBuf: number[] = [];
  private pdiBuf: number[] = [];
  private effortBuf: number[] = [];
  private counter = 0;
  private readonly MAX = 150;

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initCharts();
      this.simulator.snapshot$.pipe(takeUntil(this.destroy$)).subscribe(snap => {
        this.counter++;
        this.leftDiam.set(snap.pupillometry.leftDiameter);
        this.rightDiam.set(snap.pupillometry.rightDiameter);
        this.meanDiam.set(snap.pupillometry.meanDiameter);
        this.pdi.set(snap.pupillometry.pupilDilationIndex);

        if (this.counter % 5 !== 0) return;

        const t = new Date(snap.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        this.push(this.timeBuf, t);
        this.push(this.leftBuf, snap.pupillometry.leftDiameter);
        this.push(this.rightBuf, snap.pupillometry.rightDiameter);
        this.push(this.meanBuf, snap.pupillometry.meanDiameter);
        this.push(this.pdiBuf, snap.pupillometry.pupilDilationIndex);
        this.push(this.effortBuf, snap.auditoryEffort.effortIndex);

        if (this.timelineChart) {
          this.timelineChart.data.labels = [...this.timeBuf];
          this.timelineChart.data.datasets[0].data = [...this.leftBuf];
          this.timelineChart.data.datasets[1].data = [...this.rightBuf];
          this.timelineChart.data.datasets[2].data = [...this.meanBuf];
          this.timelineChart.update('none');
        }

        if (this.pdiChart) {
          this.pdiChart.data.labels = [...this.timeBuf];
          this.pdiChart.data.datasets[0].data = [...this.pdiBuf];
          this.pdiChart.update('none');
        }

        if (this.corrChart) {
          // Scatter: x=effort, y=PDI
          this.corrChart.data.datasets[0].data = this.effortBuf.map((e, i) => ({ x: e, y: this.pdiBuf[i] ?? 0 }));
          this.corrChart.update('none');
        }
      });
    }, 100);
  }

  private push<T>(arr: T[], val: T): void {
    arr.push(val);
    if (arr.length > this.MAX) arr.shift();
  }

  private initCharts(): void {
    const grid = 'rgba(0,212,255,0.06)';
    const tick = 'rgba(226,234,255,0.35)';
    const font = { family: 'JetBrains Mono', size: 10 };

    this.timelineChart = new Chart(this.timelineRef.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          { label: 'Olho esquerdo', data: [], borderColor: '#7b2fff', borderWidth: 1.5, pointRadius: 0, tension: 0.4, fill: false },
          { label: 'Olho direito',  data: [], borderColor: '#0066ff', borderWidth: 1.5, pointRadius: 0, tension: 0.4, fill: false },
          { label: 'Média',         data: [], borderColor: '#00d4ff', borderWidth: 2.5, pointRadius: 0, tension: 0.4, fill: 'origin',
            backgroundColor: 'rgba(0,212,255,0.06)' },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        scales: {
          x: { ticks: { color: tick, maxTicksLimit: 6, font }, grid: { color: grid } },
          y: {
            min: 2.5, max: 7.5,
            ticks: { color: tick, font, callback: (v) => `${v} mm` },
            grid: { color: grid }
          }
        },
        plugins: {
          legend: { labels: { color: tick, font, boxWidth: 12 } }
        }
      }
    } as ChartConfiguration);

    this.pdiChart = new Chart(this.pdiRef.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'PDI (%)',
          data: [],
          borderColor: '#ffd60a',
          backgroundColor: 'rgba(255,214,10,0.08)',
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4,
          fill: true,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        scales: {
          x: { ticks: { color: tick, maxTicksLimit: 6, font }, grid: { color: grid } },
          y: { ticks: { color: tick, font, callback: (v) => `${v}%` }, grid: { color: grid } }
        },
        plugins: { legend: { display: false } }
      }
    } as ChartConfiguration);

    this.corrChart = new Chart(this.corrRef.nativeElement, {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'PDI × Esforço',
          data: [],
          backgroundColor: 'rgba(0,212,255,0.5)',
          borderColor: '#00d4ff',
          pointRadius: 3,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        scales: {
          x: { min: 0, max: 100, title: { display: true, text: 'Índice de Esforço', color: tick, font }, ticks: { color: tick, font }, grid: { color: grid } },
          y: { title: { display: true, text: 'PDI (%)', color: tick, font }, ticks: { color: tick, font }, grid: { color: grid } }
        },
        plugins: { legend: { display: false } }
      }
    } as ChartConfiguration);
  }

  get dilationStatus(): string {
    const p = this.pdi();
    if (p < 10) return 'Normal';
    if (p < 25) return 'Moderado';
    return 'Elevado';
  }

  protected readonly Math = Math;

  get dilationColor(): string {
    const p = this.pdi();
    if (p < 10) return '#00ff88';
    if (p < 25) return '#ffd60a';
    return '#ff3c5f';
  }

  ngOnDestroy(): void {
    this.destroy$.next(); this.destroy$.complete();
    this.timelineChart?.destroy();
    this.pdiChart?.destroy();
    this.corrChart?.destroy();
  }
}
