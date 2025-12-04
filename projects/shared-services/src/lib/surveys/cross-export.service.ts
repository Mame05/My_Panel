// ================================================================
// CROSS EXPORT SERVICE - FRONTEND
// Service pour gérer l'export croisé côté client
// ================================================================
// Fichier: projects/shared-services/src/lib/surveys/services/cross-export.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { environment } from '@env/admin';

// ════════════════════════════════════════════════════════════
// INTERFACES
// ════════════════════════════════════════════════════════════

export interface CommonQuestion {
  key: string;
  title: string;
  type: string;
  surveys_present: number[];
  response_count: number;
  common_values?: any[];
}

export interface AvailableSegments {
  countries: { id: number; name: string; count: number }[];
  regions: { id: number; name: string; count: number }[];
  genders: { value: string; count: number }[];
  age_ranges: { range: string; count: number }[];
  professions: { id: number; name: string; count: number }[];
}

export interface CrossExportAnalysis {
  survey_ids: number[];
  surveys: {
    id: number;
    title: string;
    response_count: number;
    date_range: {
      start: string;
      end: string;
    };
  }[];
  common_questions: CommonQuestion[];
  total_responses: number;
  available_segments: AvailableSegments;
  recommended_analyses: string[];
}

export interface CrossExportPreview {
  sample_size: number;
  data_preview: any[];
  pivot_preview?: any;
  correlation_preview?: any;
  charts_preview?: any[];
}

export interface CrossExportResult {
  success: boolean;
  message?: string;
  download_url?: string;  // Était manquant
  file_url?: string;       // Ajout pour compatibilité
  file_name?: string;
  file_size?: number;
  format?: string;         // Ajout pour compatibilité
  metadata: {
    generated_at: string;
    surveys_count: number;
    responses_count: number;
    questions_analyzed: number;
    segments_applied: string[];
  };
}

export interface CrossExportDto {
  survey_ids: number[];
  questions?: {
    key: string;
    label?: string;
    aggregate: 'count' | 'percent' | 'average' | 'sum' | 'median';
  }[];
  segments?: {
    demographic?: {
      by_gender?: boolean;
      by_age?: { groups: string[] };
      by_location?: {
        level: 'country' | 'region' | 'city';
        ids?: number[];
      };
      by_profession?: boolean;
      by_education?: boolean;
    };
    behavioral?: {
      by_level?: { min?: number; max?: number };
      by_quality?: boolean;
      by_completion_time?: boolean;
      by_participation_count?: boolean;
    };
    temporal?: {
      group_by: 'day' | 'week' | 'month' | 'quarter' | 'year';
      start_date?: string;
      end_date?: string;
      compare_periods?: boolean;
    };
  };
  analysis?: {
    include_correlations?: boolean;
    include_trends?: boolean;
    include_pivot_tables?: boolean;
    confidence_level?: number;
    include_statistical_tests?: boolean;
  };
  output: {
    format: 'excel' | 'csv' | 'json' | 'powerbi';
    include_raw_data?: boolean;
    include_visualizations?: boolean;
    language?: 'fr' | 'en';
    split_by_survey?: boolean;
  };
}

// ════════════════════════════════════════════════════════════
// SERVICE
// ════════════════════════════════════════════════════════════

@Injectable({
  providedIn: 'root'
})
export class CrossExportService {
  private readonly apiUrl = `${environment.apiUrl}/surveys/cross-export`;

  // État observable pour le composant
  private analysisSubject = new BehaviorSubject<CrossExportAnalysis | null>(null);
  private previewSubject = new BehaviorSubject<CrossExportPreview | null>(null);
  private resultSubject = new BehaviorSubject<CrossExportResult | null>(null);

  public analysis$ = this.analysisSubject.asObservable();
  public preview$ = this.previewSubject.asObservable();
  public result$ = this.resultSubject.asObservable();

  constructor(private http: HttpClient) {}

  // ════════════════════════════════════════════════════════════
  // MÉTHODES PRINCIPALES
  // ════════════════════════════════════════════════════════════

  /**
   * Analyser les sondages pour détecter les questions communes
   */
  analyzeSurveys(surveyIds: number[]): Observable<CrossExportAnalysis> {
    console.log('📊 Analyse des sondages:', surveyIds);

    return this.http.post<CrossExportAnalysis>(
      `${this.apiUrl}/analyze`,
      { survey_ids: surveyIds }
    ).pipe(
      tap(analysis => {
        console.log('✅ Analyse reçue:', analysis);
        this.analysisSubject.next(analysis);
      })
    );
  }

  /**
   * Prévisualiser l'export avec configuration
   */
  previewExport(dto: CrossExportDto): Observable<CrossExportPreview> {
    console.log('👁️ Preview export:', dto);

    return this.http.post<CrossExportPreview>(
      `${this.apiUrl}/preview`,
      dto
    ).pipe(
      tap(preview => {
        console.log('✅ Preview reçu:', preview);
        this.previewSubject.next(preview);
      })
    );
  }

  /**
   * Générer l'export final
   */
  generateExport(dto: CrossExportDto): Observable<CrossExportResult> {
    console.log('⚙️ Génération export:', dto);

    return this.http.post<CrossExportResult>(
      `${this.apiUrl}/generate`,
      dto
    ).pipe(
      tap(result => {
        console.log('✅ Export généré:', result);
        this.resultSubject.next(result);
      })
    );
  }

  /**
   * Télécharger le fichier généré
   */
  downloadExport(fileUrl: string): Observable<Blob> {
    return this.http.get(fileUrl, {
      responseType: 'blob'
    });
  }

  // ════════════════════════════════════════════════════════════
  // MÉTHODES UTILITAIRES
  // ════════════════════════════════════════════════════════════

  /**
   * Réinitialiser l'état
   */
  resetState(): void {
    this.analysisSubject.next(null);
    this.previewSubject.next(null);
    this.resultSubject.next(null);
  }

  /**
   * Obtenir l'analyse courante
   */
  getCurrentAnalysis(): CrossExportAnalysis | null {
    return this.analysisSubject.value;
  }

  /**
   * Obtenir le preview courant
   */
  getCurrentPreview(): CrossExportPreview | null {
    return this.previewSubject.value;
  }

  /**
   * Obtenir le résultat courant
   */
  getCurrentResult(): CrossExportResult | null {
    return this.resultSubject.value;
  }

  /**
   * Valider la configuration d'export
   */
  validateExportConfig(dto: CrossExportDto): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validation des sondages
    if (!dto.survey_ids || dto.survey_ids.length < 2) {
      errors.push('Au moins 2 sondages requis');
    }

    // Validation des questions
    if (!dto.questions || dto.questions.length === 0) {
      errors.push('Au moins 1 question requise');
    }

    // Validation du format
    if (!dto.output || !dto.output.format) {
      errors.push('Format de sortie requis');
    }

    // Validation des segments
    if (dto.segments) {
      const hasAnySegment =
        dto.segments.demographic?.by_gender ||
        dto.segments.demographic?.by_age ||
        dto.segments.demographic?.by_location ||
        dto.segments.demographic?.by_profession ||
        dto.segments.demographic?.by_education ||
        dto.segments.behavioral?.by_level ||
        dto.segments.behavioral?.by_quality ||
        dto.segments.behavioral?.by_completion_time ||
        dto.segments.temporal;

      if (!hasAnySegment) {
        errors.push('Au moins un segment requis si segmentation activée');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Construire un DTO par défaut
   */
  buildDefaultDto(surveyIds: number[], questions: CommonQuestion[]): CrossExportDto {
    return {
      survey_ids: surveyIds,
      questions: questions.slice(0, 5).map(q => ({
        key: q.key,
        label: q.title,
        aggregate: 'percent' as const
      })),
      segments: {
        demographic: {
          by_gender: true,
          by_age: { groups: ['18-25', '26-35', '36-45', '46-55', '55+'] }
        }
      },
      analysis: {
        include_pivot_tables: true,
        include_trends: true,
        confidence_level: 0.95
      },
      output: {
        format: 'excel',
        include_raw_data: true,
        include_visualizations: true,
        language: 'fr'
      }
    };
  }

  /**
   * Formater les recommandations en HTML
   */
  formatRecommendations(recommendations: string[]): string {
    return recommendations
      .map(rec => {
        // Extraire l'icône et le texte
        const iconMatch = rec.match(/^(✅|📊|🌍|👥|📈|💎)/);
        const icon = iconMatch ? iconMatch[1] : '•';
        const text = rec.replace(/^(✅|📊|🌍|👥|📈|💎)\s*/, '');

        return `<div class="recommendation">
          <span class="rec-icon">${icon}</span>
          <span class="rec-text">${text}</span>
        </div>`;
      })
      .join('');
  }

  /**
   * Calculer les statistiques de l'export
   */
  calculateExportStats(analysis: CrossExportAnalysis): {
    totalQuestions: number;
    avgResponsesPerQuestion: number;
    coverageRate: number;
    segmentCount: number;
  } {
    const totalQuestions = analysis.common_questions.length;
    const totalResponses = analysis.common_questions.reduce(
      (sum, q) => sum + q.response_count, 0
    );
    const avgResponsesPerQuestion = totalQuestions > 0
      ? Math.round(totalResponses / totalQuestions)
      : 0;

    // Taux de couverture (questions communes / total sondages)
    const maxPossibleQuestions = analysis.survey_ids.length;
    const coverageRate = maxPossibleQuestions > 0
      ? (totalQuestions / maxPossibleQuestions) * 100
      : 0;

    // Compter les segments disponibles
    const segments = analysis.available_segments;
    const segmentCount =
      segments.countries.length +
      segments.regions.length +
      segments.genders.length +
      segments.age_ranges.length +
      segments.professions.length;

    return {
      totalQuestions,
      avgResponsesPerQuestion,
      coverageRate,
      segmentCount
    };
  }

  /**
   * Obtenir les questions recommandées
   */
  getRecommendedQuestions(
    questions: CommonQuestion[],
    maxCount: number = 5
  ): CommonQuestion[] {
    // Trier par nombre de réponses et prendre les top N
    return [...questions]
      .sort((a, b) => b.response_count - a.response_count)
      .slice(0, maxCount);
  }

  /**
   * Estimer la taille du fichier
   */
  estimateFileSize(dto: CrossExportDto, totalResponses: number): string {
    let estimatedKB = 0;

    // Base size
    estimatedKB += 10; // Headers, metadata

    // Data size
    const questionsCount = dto.questions?.length || 0;
    const bytesPerRow = questionsCount * 20; // Estimation
    estimatedKB += (totalResponses * bytesPerRow) / 1024;

    // Additional features
    if (dto.analysis?.include_pivot_tables) estimatedKB += 50;
    if (dto.analysis?.include_correlations) estimatedKB += 100;
    if (dto.output.include_visualizations) estimatedKB += 200;

    if (estimatedKB < 1024) {
      return `${Math.round(estimatedKB)} KB`;
    } else {
      return `${(estimatedKB / 1024).toFixed(1)} MB`;
    }
  }

  /**
   * Formater la durée estimée
   */
  estimateGenerationTime(totalResponses: number): string {
    const baseTime = 2; // secondes de base
    const timePerThousand = 1; // seconde par 1000 réponses

    const totalSeconds = baseTime + (totalResponses / 1000) * timePerThousand;

    if (totalSeconds < 60) {
      return `${Math.round(totalSeconds)} secondes`;
    } else {
      return `${Math.round(totalSeconds / 60)} minutes`;
    }
  }
}
