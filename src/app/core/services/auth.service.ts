import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { AuthCredentials, AuthResponse, Researcher } from '../models/user.models';

const MOCK_RESEARCHERS: Researcher[] = [
  {
    id: 'r001',
    name: 'Dr. Ana Lima',
    email: 'ana.lima@neurolab.br',
    institution: 'Universidade de São Paulo',
    role: 'researcher',
    avatar: '',
    createdAt: new Date('2023-01-15'),
  },
  {
    id: 'r002',
    name: 'Prof. Carlos Mendes',
    email: 'carlos.mendes@puc.br',
    institution: 'PUC-Rio',
    role: 'admin',
    avatar: '',
    createdAt: new Date('2022-08-20'),
  },
];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'neuro_lem_token';
  private readonly USER_KEY = 'neuro_lem_user';

  private _currentUser = signal<Researcher | null>(this.loadStoredUser());
  private _isLoading = signal(false);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);
  readonly userInitials = computed(() => {
    const u = this._currentUser();
    if (!u) return '';
    return u.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  });

  constructor(private router: Router) {}

  async login(credentials: AuthCredentials): Promise<AuthResponse> {
    this._isLoading.set(true);
    await this.delay(800);

    const researcher = MOCK_RESEARCHERS.find(r => r.email === credentials.email);
    if (!researcher || credentials.password !== 'neuro@2025') {
      this._isLoading.set(false);
      throw new Error('Credenciais inválidas. Use senha: neuro@2025');
    }

    const token = `jwt_${Math.random().toString(36).substr(2, 32)}`;
    const response: AuthResponse = {
      token,
      researcher,
      expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000),
    };

    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(researcher));
    this._currentUser.set(researcher);
    this._isLoading.set(false);
    return response;
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this._currentUser.set(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  private loadStoredUser(): Researcher | null {
    try {
      const raw = localStorage.getItem(this.USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
