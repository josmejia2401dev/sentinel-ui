import { Pipe, PipeTransform, inject } from '@angular/core';
import { EndpointResolverService } from '../../core/services/endpoint-resolver.service';

@Pipe({
  name: 'mediaUrl',
  standalone: true,
})
export class MediaUrlPipe implements PipeTransform {
  private readonly endpoints = inject(EndpointResolverService);

  transform(path: string | null | undefined): string {
    return this.endpoints.mediaUrl(path);
  }
}
