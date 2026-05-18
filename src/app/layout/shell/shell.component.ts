import { Component, signal, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../core/services/auth.service';
import { SessionService } from '../../core/services/session.service';
import { BiosignalSimulatorService } from '../../core/services/biosignal-simulator.service';

interface NavItem {
  icon: string;
  label: string;
  route: string;
  badge?: number;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule, RouterModule, RouterOutlet,
    MatIconModule, MatButtonModule, MatTooltipModule,
    MatMenuModule, MatBadgeModule, MatDividerModule
  ],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss'
})
export class ShellComponent {
  auth = inject(AuthService);
  session = inject(SessionService);
  simulator = inject(BiosignalSimulatorService);

  sidebarCollapsed = signal(false);
  mobileOpen = signal(false);
  currentTime = signal(new Date());

  navItems: NavItem[] = [
    { icon: 'dashboard', label: 'Dashboard', route: '/dashboard' },
    { icon: 'psychology', label: 'EEG', route: '/eeg' },
    { icon: 'remove_red_eye', label: 'Pupilometria', route: '/pupillometry' },
    { icon: 'analytics', label: 'Análise', route: '/analysis' },
    { icon: 'folder_open', label: 'Sessões', route: '/sessions' },
  ];

  constructor() {
    setInterval(() => this.currentTime.set(new Date()), 1000);
  }

  get user() { return this.auth.currentUser(); }
  get userInitials() { return this.auth.userInitials(); }
  get isRecording() { return this.session.isRecording(); }
  get elapsed() { return this.session.formatElapsed(this.session.elapsed()); }

  toggleSidebar() { this.sidebarCollapsed.update(v => !v); }
  toggleMobile() { this.mobileOpen.update(v => !v); }

  logout() { this.auth.logout(); }

  @HostListener('window:resize')
  onResize() {
    if (window.innerWidth > 768) this.mobileOpen.set(false);
  }

  get formattedTime(): string {
    return this.currentTime().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  get formattedDate(): string {
    return this.currentTime().toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
  }
}
