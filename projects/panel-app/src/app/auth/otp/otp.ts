import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-otp',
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
  private timer: any;

  constructor(private router: Router) {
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

    setTimeout(() => {
      this.isLoading.set(false);
      alert('✅ OTP validé ! Redirection...');
      this.router.navigate(['/login']);
    }, 1500);
  }

  resendCode(event: Event) {
    event.preventDefault();
    if (this.countdown > 0) return;

    alert('📨 Nouveau code envoyé !');
    this.startCountdown();
  }

  startCountdown() {
    this.countdown = 30;
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (this.countdown > 0) {
        this.countdown--;
      } else {
        clearInterval(this.timer);
      }
    }, 1000);
  }
}
