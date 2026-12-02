import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { AuthService, SessionUser, UserRole } from '../../../core/auth/auth.service';
import { httpErrorMessage, httpFieldErrors } from '../../../core/http/error-message';
import { emailError, normalizeSpaces, personNameError, phoneError } from '../../../core/validation/validators';

@Component({
  selector: 'app-account-card',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './component.html'
})
export class AccountCardComponent {
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);

  editing = false;
  loading = false;
  success = '';
  formError = '';

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [this.message(personNameError)]],
    email: ['', [this.message(emailError)]],
    phone: ['', [this.message(phoneError)]]
  });

  session(): SessionUser | null {
    return this.auth.session();
  }

  roleLabel(): string {
    return labelFor(this.session()?.role);
  }

  startEdit(): void {
    const current = this.session();
    if (!current) {
      return;
    }
    this.success = '';
    this.formError = '';
    this.form.setValue({
      fullName: current.fullName || '',
      email: current.email || '',
      phone: current.phone || ''
    });
    this.form.markAsUntouched();
    this.form.markAsPristine();
    this.editing = true;
  }

  cancel(): void {
    this.editing = false;
    this.formError = '';
    this.loading = false;
  }

  hasChanges(): boolean {
    const current = this.session();
    if (!current) {
      return false;
    }
    const value = this.form.getRawValue();
    return normalizeSpaces(value.fullName) !== (current.fullName || '')
      || value.email.trim().toLowerCase() !== (current.email || '').trim().toLowerCase()
      || value.phone.trim() !== (current.phone || '').trim();
  }

  save(): void {
    if (this.loading || this.form.invalid || !this.hasChanges()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.loading = true;
    this.formError = '';
    this.success = '';
    this.auth.updateProfile({
      fullName: normalizeSpaces(value.fullName),
      email: value.email.trim().toLowerCase(),
      phone: value.phone.trim()
    }).subscribe({
      next: () => {
        this.loading = false;
        this.editing = false;
        this.success = 'Datos actualizados.';
      },
      error: (error) => {
        this.loading = false;
        const fields = httpFieldErrors(error);
        this.applyFieldErrors(fields);
        this.formError = Object.keys(fields).length
          ? ''
          : httpErrorMessage(error, 'No se pudieron guardar los datos.');
      }
    });
  }

  fieldMessage(name: 'fullName' | 'email' | 'phone'): string {
    const control = this.form.controls[name];
    if (!control.touched && !control.dirty) {
      return '';
    }
    return (control.errors?.['message'] as string) || '';
  }

  private applyFieldErrors(fields: Record<string, string>): void {
    (['fullName', 'email', 'phone'] as const).forEach((name) => {
      if (fields[name]) {
        this.form.controls[name].setErrors({ message: fields[name] });
        this.form.controls[name].markAsTouched();
      }
    });
  }

  private message(check: (value: string) => string | null): ValidatorFn {
    return (control: AbstractControl) => {
      const message = check(String(control.value ?? ''));
      return message ? { message } : null;
    };
  }
}

function labelFor(role: UserRole | undefined): string {
  switch (role) {
    case 'ADMINISTRATOR':
      return 'Administrador';
    case 'DOCTOR':
      return 'Médico';
    case 'PATIENT':
      return 'Paciente';
    case 'SCHEDULER':
      return 'Agendador';
    default:
      return '';
  }
}
