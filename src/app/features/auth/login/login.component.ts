import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatSnackBarModule
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  hidePassword = signal(true);
  errorMsg = signal('');

  form = this.fb.nonNullable.group({
    email: ['ana.lima@neurolab.br', [Validators.required, Validators.email]],
    password: ['neuro@2025', Validators.required],
  });

  get isLoading() { return this.auth.isLoading(); }

  async onSubmit(): Promise<void> {
    if (this.form.invalid || this.isLoading) return;
    this.errorMsg.set('');

    try {
      await this.auth.login(this.form.getRawValue());
      this.router.navigate(['/dashboard']);
    } catch (e: any) {
      this.errorMsg.set(e.message);
    }
  }
}
