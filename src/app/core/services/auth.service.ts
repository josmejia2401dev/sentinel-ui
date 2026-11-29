import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, map, of, tap } from 'rxjs';
import { EndpointResolverService } from './endpoint-resolver.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly endpoints = inject(EndpointResolverService);

  readonly isAuthenticated = signal<boolean>(false);
  readonly username = signal<string>('');

  checkSession() {
    return this.http
      .get<{ authenticated: boolean; username: string }>(this.endpoints.apiUrl('/auth/me'))
      .pipe(
        tap((res) => {
          this.isAuthenticated.set(res.authenticated);
          this.username.set(res.username);
        }),
        map(() => true),
        catchError(() => {
          this.isAuthenticated.set(false);
          return of(false);
        })
      );
  }

  login(username: string, password: string) {
    return this.http
      .post<{ ok: boolean; username: string }>(this.endpoints.apiUrl('/auth/login'), {
        username,
        password,
      })
      .pipe(
        tap((res) => {
          this.isAuthenticated.set(true);
          this.username.set(res.username);
        })
      );
  }

  logout() {
    this.http.post(this.endpoints.apiUrl('/auth/logout'), {}).subscribe({
      complete: () => {
        this.isAuthenticated.set(false);
        this.username.set('');
        this.router.navigate(['/login']);
      },
    });
  }
}
