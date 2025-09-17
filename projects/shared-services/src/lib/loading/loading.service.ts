// ================================================================
// projects/shared-services/src/lib/loading/loading.service.ts
// ================================================================
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private loadingCounter = 0;

  public loading$ = this.loadingSubject.asObservable();

  setLoading(loading: boolean): void {
    if (loading) {
      this.loadingCounter++;
    } else {
      this.loadingCounter = Math.max(0, this.loadingCounter - 1);
    }

    this.loadingSubject.next(this.loadingCounter > 0);
  }

  get isLoading(): boolean {
    return this.loadingSubject.value;
  }
}
