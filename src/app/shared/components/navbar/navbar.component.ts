import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { AuthService } from '../../../core/services/auth.service';
import { EventService } from '../../../core/services/event.service';
import { EndpointResolverService } from '../../../core/services/endpoint-resolver.service';
import { StorageStatus } from '../../../core/models/nvr.models';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, ButtonModule, ProgressBarModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly endpoints = inject(EndpointResolverService);
  private readonly eventService = inject(EventService);
  private readonly destroyRef = inject(DestroyRef);

  readonly storage = signal<StorageStatus | null>(null);

  ngOnInit(): void {
    this.refreshStorage();
    const timer = setInterval(() => this.refreshStorage(), 15000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  private refreshStorage(): void {
    this.eventService.getStorage().subscribe({
      next: (data) => this.storage.set(data),
    });
  }
}
