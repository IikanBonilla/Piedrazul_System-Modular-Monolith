import { Component, inject } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { AccountCardComponent } from '../../../shared/components/account-card/component';

@Component({
  selector: 'app-patient-home',
  standalone: true,
  imports: [AccountCardComponent],
  templateUrl: './component.html'
})
export class PatientHomeComponent {
  private auth = inject(AuthService);

  get session() {
    return this.auth.session();
  }
}
