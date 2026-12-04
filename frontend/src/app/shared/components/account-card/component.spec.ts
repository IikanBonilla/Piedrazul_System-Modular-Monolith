import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AccountCardComponent } from './component';

describe('AccountCardComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.setItem('piedrazul.session', JSON.stringify({
      token: 'token-demo',
      expiresAt: Date.now() + 60_000,
      id: 5,
      username: 'paciente',
      fullName: 'Juan Perez',
      role: 'PATIENT',
      doctorId: null,
      email: 'juan@example.com',
      phone: '3001234567'
    }));
    await TestBed.configureTestingModule({
      imports: [AccountCardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('shows the account in read mode', () => {
    const fixture = TestBed.createComponent(AccountCardComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('paciente');
    expect(text).toContain('juan@example.com');
    expect(text).toContain('3001234567');
    expect(text).toContain('Paciente');
    expect(fixture.nativeElement.querySelector('button').textContent).toContain('Editar');
  });

  it('opens the editor and blocks an invalid name', () => {
    const fixture = TestBed.createComponent(AccountCardComponent);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.form.controls.fullName.setValue('A1');
    component.form.controls.fullName.markAsTouched();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Usa solo letras');
    expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBe(true);
    httpMock.expectNone('/api/v1/auth/me');
  });

  it('shows the server error next to the email field', () => {
    const fixture = TestBed.createComponent(AccountCardComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    component.startEdit();
    component.form.controls.email.setValue('otro@example.com');
    fixture.detectChanges();

    component.save();
    const request = httpMock.expectOne('/api/v1/auth/me');
    request.flush(
      { code: 'DUPLICATE', message: 'Este correo electrónico ya está registrado.', fields: { email: 'Este correo electrónico ya está registrado.' } },
      { status: 409, statusText: 'Conflict' }
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Este correo electrónico ya está registrado.');
  });

  it('saves the profile and shows the success message', () => {
    const fixture = TestBed.createComponent(AccountCardComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    component.startEdit();
    component.form.setValue({
      fullName: 'Ana Ruiz',
      email: 'ana@example.com',
      phone: '3001112233'
    });
    fixture.detectChanges();

    component.save();
    const request = httpMock.expectOne('/api/v1/auth/me');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-demo');
    request.flush({
      expiresAt: Date.now() + 60_000,
      id: 5,
      username: 'paciente',
      fullName: 'Ana Ruiz',
      role: 'PATIENT',
      doctorId: null,
      email: 'ana@example.com',
      phone: '3001112233'
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Datos actualizados.');
    expect(fixture.nativeElement.textContent).toContain('ana@example.com');
    expect(fixture.nativeElement.textContent).toContain('3001112233');
    expect(component.session()?.fullName).toBe('Ana Ruiz');
    expect(component.session()?.token).toBe('token-demo');
  });

  it('enables Save only when the phone has exactly 10 digits (boundary 9 / 10 / 11)', () => {
    const fixture = TestBed.createComponent(AccountCardComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    component.startEdit();
    fixture.detectChanges();

    const saveDisabled = (phone: string): boolean => {
      component.form.controls.phone.setValue(phone);
      component.form.controls.phone.markAsTouched();
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('button[type="submit"]').disabled as boolean;
    };

    expect(saveDisabled('300987654')).toBe(true);    // 9 dígitos: rechazado
    expect(saveDisabled('3009876543')).toBe(false);  // 10 dígitos: aceptado
    expect(saveDisabled('30098765432')).toBe(true);  // 11 dígitos: rechazado
    httpMock.expectNone('/api/v1/auth/me');
  });
});
