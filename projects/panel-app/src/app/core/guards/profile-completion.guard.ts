// ================================================================
// PROFILE COMPLETION GUARD - Redirection obligatoire si profil incomplet
// projects/panel-app/src/app/core/guards/profile-completion.guard.ts
// ================================================================

import { Injectable } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AuthService } from '@services/auth/auth.service';

@Injectable({
  providedIn: 'root'
})
export class ProfileCompletionGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> {
    console.log('🔍 PROFILE COMPLETION GUARD - Checking profile...');

    return this.authService.getProfile().pipe(
      map(user => {
        console.log('👤 USER PROFILE:', {
          id: user.id,
          email: user.email,
          country_id: user.country_id,
          region_id: user.region_id,
          city_id: user.city_id,
          profession_id: user.profession_id,
          education_level_id: user.education_level_id,
          gender: user.gender,
          birth_date: user.birth_date
        });

        // ✅ VÉRIFIER SI TOUTES LES INFOS OBLIGATOIRES SONT REMPLIES
        const isProfileComplete = this.checkProfileCompletion(user);

        if (!isProfileComplete) {
          console.log('❌ PROFIL INCOMPLET - Redirection vers /complete-profile');

          // 🚨 REDIRECTION OBLIGATOIRE
          this.router.navigate(['/complete-profile'], {
            queryParams: { returnUrl: state.url }
          });

          return false;
        }

        console.log('✅ PROFIL COMPLET - Accès autorisé');
        return true;
      }),
      catchError(error => {
        console.error('❌ ERROR CHECKING PROFILE:', error);
        // En cas d'erreur, on laisse passer (éviter de bloquer l'app)
        return of(true);
      })
    );
  }

  /**
   * Vérifier si le profil est complet
   * TOUS ces champs sont OBLIGATOIRES
   */
  private checkProfileCompletion(user: any): boolean {
    const requiredFields = [
      user.country_id,
      user.region_id,
      user.city_id,
      user.profession_id,
      user.education_level_id,
      user.gender,
      user.birth_date
    ];

    // ✅ TOUS les champs doivent être remplis
    const allFieldsFilled = requiredFields.every(field =>
      field !== null && field !== undefined && field !== ''
    );

    console.log('📋 PROFILE COMPLETION CHECK:', {
      country_id: !!user.country_id,
      region_id: !!user.region_id,
      city_id: !!user.city_id,
      profession_id: !!user.profession_id,
      education_level_id: !!user.education_level_id,
      gender: !!user.gender,
      birth_date: !!user.birth_date,
      isComplete: allFieldsFilled
    });

    return allFieldsFilled;
  }
}
