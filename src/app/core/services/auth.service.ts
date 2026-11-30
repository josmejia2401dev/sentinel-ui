import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { EndpointResolverService } from './endpoint-resolver.service';
import { setStoredAuthToken } from '../config/api.config';

export interface AuthSession {
  authenticated: boolean;
  username?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly endpoints = inject(EndpointResolverService);

  readonly isAuthenticated = signal<boolean>(false);
  readonly currentUser = signal<string>('admin');

  checkSession(): Observable<boolean> {
    return this.http.get<AuthSession>(this.endpoints.apiUrl('/auth/me')).pipe(
      tap((res) => {
        this.isAuthenticated.set(res.authenticated);
        if (res.username) this.currentUser.set(res.username);
      }),
      map((res) => res.authenticated),
      catchError(() => {
        this.isAuthenticated.set(false);
        setStoredAuthToken(null);
        return of(false);
      })
    );
  }

  login(username: string, password: string): Observable<boolean> {
    return this.http
      .post<{ ok: boolean; username: string; token?: string }>(
        this.endpoints.apiUrl('/auth/login'),
        { username, password }
      )
      .pipe(
        tap((res) => {
          if (res.token) {
            setStoredAuthToken(res.token);
          }
          this.isAuthenticated.set(true);
          this.currentUser.set(res.username);
        }),
        map((res) => res.ok)
      );
  }

  logout(): void {
    this.http.post(this.endpoints.apiUrl('/auth/logout'), {}).subscribe({
      complete: () => {
        setStoredAuthToken(null);
        this.isAuthenticated.set(false);
        void this.router.navigate(['/login']);
      },
      error: () => {
        setStoredAuthToken(null);
        this.isAuthenticated.set(false);
        void this.router.navigate(['/login']);
      },
    });
  }
}