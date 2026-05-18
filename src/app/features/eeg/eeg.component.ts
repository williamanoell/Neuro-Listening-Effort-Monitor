import { Component, OnInit, OnDestroy, AfterViewInit, ViewChildren, QueryList, ElementRef, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSliderModule } from '@angular/material/slider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { BiosignalSimulatorService } from '../../core/services/biosignal-simulator.service';
import { EEG_CHANNELS, EEGChannel } from '../../core/models/biosignal.models';

Chart.register(...registerables);

const CHANNEL_COLORS: Record<string,string> = {
  Fp1: '#00d4ff', Fp2: '#00b8ff',
  F3:  '#00ff88', F4:  '#00e67a',
  C3:  '#7b2fff', C4:  '#9b4fff',
  P3:  '#ffd60a', P4:  '#ffb800',
};

const BAND_COLORS: Record<string, string> = {
  delta: '#7b2fff', theta: '#0066ff',
  alpha: '#00d4ff', beta: '#00ff88', gamma: '#ffd60a',
};

const MAX_PTS = 200;

@Component({
  selector: 'app-eeg',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, MatTabsModule, MatSliderModule, MatTooltipModule],
  templateUrl: './eeg.component.html',
  styleUrl: './eeg.component.scss'
})
export class EEGComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren('channelCanvas') channelCanvases!: QueryList<ElementRef<HTMLCanvasElement>>;
  @ViewChildren('bandCanvas') bandCanvases!: QueryList<ElementRef<HTMLCanvasElement>>;

  private destroy$ = new Subject<void>();
  private channelCharts: Chart[] = [];
  private bandCharts: Map<string, Chart> = new Map();
  private channelBuffers: Map<string, number[]> = new Map();

  simulator = inject(BiosignalSimulatorService);

  channels = EEG_CHANNELS as unknown as EEGChannel[];
  channelColors: Record<string, string> = CHANNEL_COLORS;
  bands = Object.keys(BAND_COLORS) as (keyof typeof BAND_COLORS)[];
  bandColors = BAND_COLORS;
  bandLabels: Record<string, string> = {
    delta: 'Delta (0.5–4 Hz)', theta: 'Theta (4–8 Hz)',
    alpha: 'Alpha (8–13 Hz)', beta: 'Beta (13–30 Hz)', gamma: 'Gamma (>30 Hz)'
  };

  // Live band powers
  delta = signal(0); theta = signal(0); alpha = signal(0); beta = signal(0); gamma = signal(0);
  // Band power history for sparklines
  private bandBuffers: Map<string, number[]> = new Map([
    ['delta', []], ['theta', []], ['alpha', []], ['beta', []], ['gamma', []]
  ]);

  gain = signal(50);
  activeTab = signal(0);

  private chartUpdateCounter = 0;

  ngOnInit(): void {
    EEG_CHANNELS.forEach(ch => this.channelBuffers.set(ch, []));
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initChannelCharts();
      this.initBandCharts();
      this.simulator.snapshot$.pipe(takeUntil(this.destroy$)).subscribe(snap => {
        this.chartUpdateCounter++;

        // Update band signals
        this.delta.set(snap.eeg.delta);
        this.theta.set(snap.eeg.theta);
        this.alpha.set(snap.eeg.alpha);
        this.beta.set(snap.eeg.beta);
        this.gamma.set(snap.eeg.gamma);

        if (this.chartUpdateCounter % 3 !== 0) return; // update at ~17Hz

        // Update channel charts
        EEG_CHANNELS.forEach((ch, i) => {
          const buf = this.channelBuffers.get(ch)!;
          const val = (snap.eeg.channels[ch] ?? 0) * (this.gain() / 50);
          buf.push(val);
          if (buf.length > MAX_PTS) buf.shift();
          const chart = this.channelCharts[i];
          if (chart) {
            chart.data.datasets[0].data = [...buf];
            chart.update('none');
          }
        });

        // Update band history for sparklines
        this.bands.forEach(band => {
          const buf = this.bandBuffers.get(band)!;
          buf.push((snap.eeg as unknown as Record<string, number>)[band]);
          if (buf.length > 60) buf.shift();
          const chart = this.bandCharts.get(band);
          if (chart) {
            chart.data.datasets[0].data = [...buf];
            chart.update('none');
          }
        });
      });
    }, 100);
  }

  private initChannelCharts(): void {
    this.channelCanvases.forEach((ref, i) => {
      const ch = EEG_CHANNELS[i];
      const color = CHANNEL_COLORS[ch];
      const chart = new Chart(ref.nativeElement, {
        type: 'line',
        data: {
          labels: Array(MAX_PTS).fill(''),
          datasets: [{
            data: Array(MAX_PTS).fill(0),
            borderColor: color,
            borderWidth: 1.5,
            pointRadius: 0,
            fill: false,
            tension: 0.1,
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, animation: false,
          scales: {
            x: { display: false },
            y: {
              min: -80, max: 80,
              ticks: { color: 'rgba(226,234,255,0.3)', font: { family: 'JetBrains Mono', size: 9 }, maxTicksLimit: 3 },
              grid: { color: 'rgba(0,212,255,0.05)' }
            }
          },
          plugins: { legend: { display: false } }
        }
      } as ChartConfiguration);
      this.channelCharts.push(chart);
    });
  }

  private initBandCharts(): void {
    this.bandCanvases.forEach((ref, i) => {
      const band = this.bands[i];
      const color = BAND_COLORS[band];
      const chart = new Chart(ref.nativeElement, {
        type: 'line',
        data: {
          labels: Array(60).fill(''),
          datasets: [{
            data: Array(60).fill(0),
            borderColor: color,
            backgroundColor: color.replace(')', ',0.1)').replace('rgb', 'rgba'),
            borderWidth: 2,
            pointRadius: 0,
            fill: true,
            tension: 0.4,
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, animation: false,
          scales: { x: { display: false }, y: { display: false } },
          plugins: { legend: { display: false } }
        }
      } as ChartConfiguration);
      this.bandCharts.set(band, chart);
    });
  }

  getBandValue(band: string): number {
    const map: Record<string, () => number> = {
      delta: () => this.delta(), theta: () => this.theta(),
      alpha: () => this.alpha(), beta: () => this.beta(), gamma: () => this.gamma(),
    };
    return map[band]?.() ?? 0;
  }

  get dominantBand(): string {
    const vals = { delta: this.delta(), theta: this.theta(), alpha: this.alpha(), beta: this.beta(), gamma: this.gamma() };
    return Object.entries(vals).sort((a, b) => b[1] - a[1])[0][0];
  }

  hexToRgb(hex: string): string {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return '0,212,255';
    return `${parseInt(result[1],16)},${parseInt(result[2],16)},${parseInt(result[3],16)}`;
  }

  getChannelIntensity(ch: string): number {
    const sim = this.simulator.snapshot$;
    return 0.6;
  }

  get electrodePositions() {
    return [
      { ch: 'Fp1', x: 115, y: 50 }, { ch: 'Fp2', x: 185, y: 50 },
      { ch: 'F3',  x:  80, y: 100 }, { ch: 'F4',  x: 220, y: 100 },
      { ch: 'C3',  x:  55, y: 155 }, { ch: 'C4',  x: 245, y: 155 },
      { ch: 'P3',  x:  80, y: 210 }, { ch: 'P4',  x: 220, y: 210 },
    ];
  }

  protected readonly Math = Math;

  ngOnDestroy(): void {
    this.destroy$.next(); this.destroy$.complete();
    this.channelCharts.forEach(c => c.destroy());
    this.bandCharts.forEach(c => c.destroy());
  }
}
