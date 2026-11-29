import { MediaUrlPipe } from '../../../../shared/pipes/media-url.pipe';
import { Component, input, output } from '@angular/core';
import { DatePipe, NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CheckboxModule } from 'primeng/checkbox';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { Profile } from '../../../../core/models/nvr.models';

@Component({
  selector: 'app-profile-card',
  standalone: true,
  imports: [MediaUrlPipe, DatePipe, NgClass, FormsModule, CheckboxModule, TagModule, ButtonModule],
  templateUrl: './profile-card.component.html',
  styleUrl: './profile-card.component.css',
})
export class ProfileCardComponent {
  readonly profile = input.required<Profile>();
  readonly selected = input<boolean>(false);

  readonly selectionChanged = output<boolean>();
  readonly editRequested = output<Profile>();
  readonly deleteRequested = output<Profile>();
}
