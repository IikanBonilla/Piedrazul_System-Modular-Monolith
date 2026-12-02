import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AccountCardComponent } from '../../../shared/components/account-card/component';

@Component({
  selector: 'app-doctor-home',
  standalone: true,
  imports: [RouterLink, AccountCardComponent],
  templateUrl: './component.html'
})
export class DoctorHomeComponent {
  private auth = inject(AuthService);

  get session() {
    return this.auth.session();
  }
}
