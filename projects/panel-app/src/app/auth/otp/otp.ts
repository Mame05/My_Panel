import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from 'shared-services/lib/auth/auth.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-otp',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './otp.html',
  styleUrl: './otp.scss'
})
export class Otp {
  otpDigits = Array(6).fill(0);
  otp: string[] = ['', '', '', '', '', ''];
  isLoading = signal(false);
  isSubmitted = false;
  countdown = 30; // Compte à rebours initial
  phone!: string; // ✅ Stocke le téléphone
  private timer: any;

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService,
    private router: Router
  ) {
     this.route.queryParams.subscribe(params => {
      this.phone = params['phone'];
    });
    
    this.startCountdown();
  }

  onInput(event: any, index: number) {
    const input = event.target as HTMLInputElement;
    const value = input.value.replace(/[^0-9]/g, '');
    this.otp[index] = value;

    if (value && index < 5) {
      const next = input.nextElementSibling as HTMLInputElement;
      next?.focus();
    }
  }

  onKeyDown(event: KeyboardEvent, index: number) {
    const input = event.target as HTMLInputElement;
    if (event.key === 'Backspace' && !input.value && index > 0) {
      const prev = input.previousElementSibling as HTMLInputElement;
      prev?.focus();
    }
  }

  isComplete(): boolean {
    return this.otp.every((digit) => digit !== '');
  }

  onSubmit() {
    this.isSubmitted = true;
    if (!this.isComplete()) return;

    this.isLoading.set(true);
    const otpCode = this.otp.join('');
    console.log('Code OTP soumis:', otpCode);

    const payload = {
      phone: this.phone,
      code: otpCode,
      type: 'phone_verification'
    };

    this.authService.verifyOtp(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        Swal.fire({
          icon: 'success',
          title: 'Compte vérifié ✅',
          text: 'Vous pouvez maintenant vous connecter',
          timer: 2000,
          showConfirmButton: false,
          didClose: () => this.router.navigate(['/login'])
        });
      },
      error: (err) => {
        this.isLoading.set(false);
        Swal.fire({
          icon: 'error',
          title: 'Code invalide',
          text: err.error?.message || 'Veuillez réessayer.'
        });
      }
    });
  }

   resendCode(event: Event) {
    event.preventDefault();
    if (this.countdown > 0) return;

    this.authService.resendOtp({ phone: this.phone, type: 'phone_verification' })
      .subscribe({
        next: () => {
          Swal.fire('✅ Nouveau code envoyé', '', 'success');
          this.startCountdown();
        }
      });
  }



  startCountdown() {
    this.countdown = 30;
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (this.countdown > 0) this.countdown--;
      else clearInterval(this.timer);
    }, 1000);
  }
}

