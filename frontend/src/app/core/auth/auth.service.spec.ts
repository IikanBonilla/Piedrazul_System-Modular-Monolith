import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('AuthService.updateProfile', () => {
  let httpMock: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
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
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    auth = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('patches the profile and refreshes the session without replacing the token', () => {
    const token = auth.session()?.token;

    auth.updateProfile({
      fullName: 'Ana Ruiz',
      email: 'ana@example.com',
      phone: '3001112233'
    }).subscribe();

    const request = httpMock.expectOne('/api/v1/auth/me');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-demo');
    expect(request.request.body).toEqual({
      fullName: 'Ana Ruiz',
      email: 'ana@example.com',
      phone: '3001112233'
    });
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

    expect(auth.session()?.fullName).toBe('Ana Ruiz');
    expect(auth.session()?.email).toBe('ana@example.com');
    expect(auth.session()?.phone).toBe('3001112233');
    expect(auth.session()?.token).toBe(token);
    expect(auth.session()?.username).toBe('paciente');
  });
});
