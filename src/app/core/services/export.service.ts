import { Injectable } from '@angular/core';
import { SessionRecord } from '../models/biosignal.models';

@Injectable({ providedIn: 'root' })
export class ExportService {

  exportCSV(session: SessionRecord): void {
    const headers = [
      'timestamp', 'eeg_alpha', 'eeg_beta', 'eeg_theta', 'eeg_delta',
      'pupil_left', 'pupil_right', 'pupil_mean', 'pupil_pdi',
      'hr_bpm', 'hr_hrv', 'effort_index', 'effort_level', 'cognitive_load', 'snr'
    ];

    const rows = session.snapshots.map(s => [
      new Date(s.timestamp).toISOString(),
      s.eeg.alpha.toFixed(2), s.eeg.beta.toFixed(2), s.eeg.theta.toFixed(2), s.eeg.delta.toFixed(2),
      s.pupillometry.leftDiameter, s.pupillometry.rightDiameter, s.pupillometry.meanDiameter, s.pupillometry.pupilDilationIndex,
      s.heartRate.bpm, s.heartRate.hrv,
      s.auditoryEffort.effortIndex, s.auditoryEffort.effortLevel,
      s.auditoryEffort.cognitiveLoad, s.auditoryEffort.snr
    ].join(','));

    const csv = [headers.join(','), ...rows].join('\n');
    this.downloadFile(csv, `neuro-lem_session_${session.id}.csv`, 'text/csv');
  }

  exportSessionJSON(session: SessionRecord): void {
    const json = JSON.stringify(session, null, 2);
    this.downloadFile(json, `neuro-lem_session_${session.id}.json`, 'application/json');
  }

  exportSummaryReport(sessions: SessionRecord[]): void {
    const lines = [
      'NEURO-LEM — RELATÓRIO DE SESSÕES',
      '='.repeat(50),
      `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
      `Total de sessões: ${sessions.length}`,
      '',
    ];

    sessions.forEach(s => {
      lines.push(`Sessão: ${s.id}`);
      lines.push(`  Participante: ${s.participantId}`);
      lines.push(`  Condição: ${s.condition}`);
      lines.push(`  Início: ${new Date(s.startTime).toLocaleString('pt-BR')}`);
      lines.push(`  Duração: ${s.duration ?? 0}s`);
      if (s.summary) {
        lines.push(`  Índice médio de esforço: ${s.summary.meanEffortIndex}`);
        lines.push(`  Distribuição: Baixo ${s.summary.effortDistribution.low}% | Moderado ${s.summary.effortDistribution.moderate}% | Alto ${s.summary.effortDistribution.high}%`);
        lines.push(`  FC média: ${s.summary.meanHeartRate} bpm`);
        lines.push(`  Pupila média: ${s.summary.meanPupilDiameter} mm`);
      }
      lines.push('-'.repeat(40));
    });

    this.downloadFile(lines.join('\n'), 'neuro-lem_report.txt', 'text/plain');
  }

  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
