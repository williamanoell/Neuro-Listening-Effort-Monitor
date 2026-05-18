import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../core/services/session.service';
import { ExportService } from '../../core/services/export.service';
import { SessionRecord } from '../../core/models/biosignal.models';

@Component({
  selector: 'app-sessions',
  standalone: true,
  imports: [
    CommonModule, MatIconModule, MatButtonModule, MatSnackBarModule,
    MatTooltipModule, MatFormFieldModule, MatInputModule, FormsModule
  ],
  templateUrl: './sessions.component.html',
  styleUrl: './sessions.component.scss'
})
export class SessionsComponent {
  sessionService = inject(SessionService);
  exportService = inject(ExportService);
  private snackBar = inject(MatSnackBar);

  searchQuery = signal('');
  selectedSession = signal<SessionRecord | null>(null);

  filteredSessions = computed(() => {
    const q = this.searchQuery().toLowerCase();
    return this.sessionService.sessions().filter(s =>
      !q ||
      s.participantId.toLowerCase().includes(q) ||
      s.condition.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q)
    );
  });

  selectSession(s: SessionRecord): void {
    this.selectedSession.set(s === this.selectedSession() ? null : s);
  }

  exportCSV(s: SessionRecord, event: Event): void {
    event.stopPropagation();
    this.exportService.exportCSV(s);
    this.snackBar.open('CSV exportado com sucesso', 'OK', { duration: 2000 });
  }

  exportJSON(s: SessionRecord, event: Event): void {
    event.stopPropagation();
    this.exportService.exportSessionJSON(s);
    this.snackBar.open('JSON exportado com sucesso', 'OK', { duration: 2000 });
  }

  exportAllReport(): void {
    this.exportService.exportSummaryReport(this.sessionService.sessions());
    this.snackBar.open('Relatório exportado', 'OK', { duration: 2000 });
  }

  deleteSession(s: SessionRecord, event: Event): void {
    event.stopPropagation();
    this.sessionService.deleteSession(s.id);
    if (this.selectedSession()?.id === s.id) this.selectedSession.set(null);
    this.snackBar.open('Sessão removida', 'OK', { duration: 2000 });
  }

  formatDate(d: Date | string): string {
    return new Date(d).toLocaleString('pt-BR');
  }

  formatDuration(s: number | undefined): string {
    if (!s) return '--';
    const m = Math.floor(s / 60), sec = s % 60;
    return `${m}m ${sec}s`;
  }

  getEffortClass(index: number): string {
    if (index < 35) return 'low';
    if (index < 65) return 'moderate';
    return 'high';
  }
}
