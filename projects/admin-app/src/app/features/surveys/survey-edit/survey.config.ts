// ================================================================
// SURVEYJS CONFIGURATION - AFRIK SURVEY V2
// ================================================================
// Fichier: projects/admin-app/src/app/features/surveys/survey-edit/survey.config.ts

import { ITheme } from 'survey-core';
import { editorLocalization } from 'survey-creator-core';

// ================================================================
// LOCALISATION FRANÇAISE
// ================================================================

export function setupSurveyJSLocalization() {
  // Traductions françaises personnalisées
  const frenchStrings = {
    // Éditeur
    ed: {
      survey: "Sondage",
      editSurvey: "Modifier le sondage",
      addNewPage: "Ajouter une nouvelle page",
      moveRight: "Déplacer à droite",
      moveLeft: "Déplacer à gauche",
      deletePage: "Supprimer la page",
      editPage: "Modifier la page",
      edit: "Modifier",
      newPageName: "page",
      newQuestionName: "question",
      newPanelName: "panneau",
      newTextItemName: "texte",
      testSurvey: "Tester le sondage",
      themeSurvey: "Thèmes",
      defaultV2Theme: "Par défaut",
      modernTheme: "Moderne",
      defaultTheme: "Par défaut (ancien)",
      navigateToMsg: "Vous devez naviguer vers",
      logic: "Logique",
      embedSurvey: "Intégrer le sondage",
      translation: "Traduction",
      saveSurvey: "Sauvegarder le sondage",
      saveSurveyTooltip: "Sauvegarder le sondage",
      designer: "Concepteur",
      jsonEditor: "Éditeur JSON",
      jsonHideErrors: "Masquer les erreurs",
      jsonShowErrors: "Afficher les erreurs",
      undo: "Annuler",
      redo: "Rétablir",
      undoTooltip: "Annuler le dernier changement",
      redoTooltip: "Rétablir le changement",
      showMoreChoices: "Afficher plus",
      showLessChoices: "Afficher moins",
      copy: "Copier",
      cut: "Couper",
      paste: "Coller",
      copyTooltip: "Copier la sélection dans le presse-papiers",
      cutTooltip: "Couper la sélection dans le presse-papiers",
      pasteTooltip: "Coller depuis le presse-papiers",
      options: "Options",
      generateValidJSON: "Générer un JSON valide",
      generateReadableJSON: "Générer un JSON lisible",
      toolbox: "Boîte à outils",
      "property-grid": "Propriétés",
      toolboxGeneralCategory: "Général",
      correctJSON: "Veuillez corriger le JSON.",
      surveyResults: "Résultat du sondage : ",
      surveyResultsTable: "Sous forme de tableau",
      surveyResultsJson: "Sous forme de JSON",
      resultsTitle: "Titre de la question",
      resultsName: "Nom de la question",
      resultsValue: "Valeur de la réponse",
      resultsDisplayValue: "Valeur affichée",
      modified: "Modifié",
      saving: "Sauvegarde en cours",
      saved: "Sauvegardé"
    },
    // Propriétés des questions
    pe: {
      apply: "Appliquer",
      ok: "OK",
      save: "Sauvegarder",
      clear: "Effacer",
      saveTooltip: "Sauvegarder",
      cancel: "Annuler",
      set: "Définir",
      reset: "Réinitialiser",
      change: "Changer",
      refresh: "Actualiser",
      close: "Fermer",
      delete: "Supprimer",
      add: "Ajouter",
      addNew: "Ajouter nouveau",
      addItem: "Cliquez pour ajouter un élément...",
      removeItem: "Cliquez pour supprimer l'élément...",
      dragItem: "Glisser l'élément",
      addOther: "Autre",
      addSelectAll: "Tout sélectionner",
      addNone: "Aucun",
      removeAll: "Tout supprimer",
      edit: "Modifier",
      back: "Retour sans sauvegarder",
      backTooltip: "Retour sans sauvegarder",
      saveAndBack: "Sauvegarder et retour",
      saveAndBackTooltip: "Sauvegarder et retour"
    },
    // Types de questions
    qt: {
      default: "Par défaut",
      checkbox: "Cases à cocher",
      comment: "Commentaire",
      dropdown: "Liste déroulante",
      file: "Fichier",
      html: "HTML",
      matrix: "Matrice (choix unique)",
      matrixdropdown: "Matrice (choix multiples)",
      matrixdynamic: "Matrice (lignes dynamiques)",
      multipletext: "Texte multiple",
      panel: "Panneau",
      paneldynamic: "Panneau (dynamique)",
      radiogroup: "Boutons radio",
      rating: "Évaluation",
      ranking: "Classement",
      text: "Texte simple",
      boolean: "Oui/Non",
      expression: "Expression (lecture seule)",
      signaturepad: "Signature",
      image: "Image",
      imagepicker: "Sélecteur d'images"
    }
  };

  // Appliquer les traductions
  (editorLocalization.locales as any)["fr"] = frenchStrings;
  editorLocalization.currentLocale = "fr";
}

// ================================================================
// THÈME AFRIK SURVEY V2
// ================================================================

export const AfrikSurveyTheme: ITheme = {
  themeName: "afrik-survey-v2",
  colorPalette: "light",
  isPanelless: false,
  backgroundImage: "",
  backgroundOpacity: 1,
  backgroundImageAttachment: "scroll",
  backgroundImageFit: "cover",
  cssVariables: {
    "--sjs-general-backcolor": "rgba(255, 255, 255, 1)",
    "--sjs-general-backcolor-dark": "rgba(248, 248, 248, 1)",
    "--sjs-general-backcolor-dim": "#f3f3f3",
    "--sjs-general-backcolor-dim-light": "rgba(249, 249, 249, 1)",
    "--sjs-general-backcolor-dim-dark": "rgba(243, 243, 243, 1)",
    "--sjs-general-forecolor": "rgba(0, 0, 0, 0.91)",
    "--sjs-general-forecolor-light": "rgba(0, 0, 0, 0.45)",
    "--sjs-general-dim-forecolor": "rgba(0, 0, 0, 0.91)",
    "--sjs-general-dim-forecolor-light": "rgba(0, 0, 0, 0.45)",
    "--sjs-primary-backcolor": "#FF6B35",
    "--sjs-primary-backcolor-light": "rgba(255, 107, 53, 0.1)",
    "--sjs-primary-backcolor-dark": "rgba(230, 77, 26, 1)",
    "--sjs-primary-forecolor": "rgba(255, 255, 255, 1)",
    "--sjs-primary-forecolor-light": "rgba(255, 255, 255, 0.25)",
    "--sjs-base-unit": "8px",
    "--sjs-corner-radius": "4px",
    "--sjs-secondary-backcolor": "#4ECDC4",
    "--sjs-secondary-backcolor-light": "rgba(78, 205, 196, 0.1)",
    "--sjs-secondary-backcolor-semi-light": "rgba(78, 205, 196, 0.25)",
    "--sjs-secondary-forecolor": "rgba(255, 255, 255, 1)",
    "--sjs-secondary-forecolor-light": "rgba(255, 255, 255, 0.25)",
    "--sjs-shadow-small": "0px 1px 2px 0px rgba(0, 0, 0, 0.15)",
    "--sjs-shadow-medium": "0px 2px 6px 0px rgba(0, 0, 0, 0.1)",
    "--sjs-shadow-large": "0px 8px 16px 0px rgba(0, 0, 0, 0.1)",
    "--sjs-shadow-inner": "inset 0px 1px 2px 0px rgba(0, 0, 0, 0.15)",
    "--sjs-border-light": "rgba(0, 0, 0, 0.09)",
    "--sjs-border-default": "rgba(0, 0, 0, 0.16)",
    "--sjs-border-inside": "rgba(0, 0, 0, 0.16)",
    "--sjs-special-red": "rgba(229, 10, 62, 1)",
    "--sjs-special-red-light": "rgba(229, 10, 62, 0.1)",
    "--sjs-special-red-forecolor": "rgba(255, 255, 255, 1)",
    "--sjs-special-green": "rgba(25, 179, 148, 1)",
    "--sjs-special-green-light": "rgba(25, 179, 148, 0.1)",
    "--sjs-special-green-forecolor": "rgba(255, 255, 255, 1)",
    "--sjs-special-blue": "rgba(67, 127, 217, 1)",
    "--sjs-special-blue-light": "rgba(67, 127, 217, 0.1)",
    "--sjs-special-blue-forecolor": "rgba(255, 255, 255, 1)",
    "--sjs-special-yellow": "rgba(255, 152, 20, 1)",
    "--sjs-special-yellow-light": "rgba(255, 152, 20, 0.1)",
    "--sjs-special-yellow-forecolor": "rgba(255, 255, 255, 1)",
    "--sjs-article-font-xx-large-textDecoration": "none",
    "--sjs-article-font-xx-large-fontWeight": "700",
    "--sjs-article-font-xx-large-fontStyle": "normal",
    "--sjs-article-font-xx-large-fontStretch": "normal",
    "--sjs-article-font-xx-large-letterSpacing": "0",
    "--sjs-article-font-xx-large-lineHeight": "64px",
    "--sjs-article-font-xx-large-paragraphIndent": "0px",
    "--sjs-article-font-xx-large-textCase": "none",
    "--sjs-article-font-xx-large-fontFamily": "Inter, sans-serif",
    "--sjs-article-font-xx-large-fontSize": "64px",
    "--sjs-article-font-x-large-textDecoration": "none",
    "--sjs-article-font-x-large-fontWeight": "700",
    "--sjs-article-font-x-large-fontStyle": "normal",
    "--sjs-article-font-x-large-fontStretch": "normal",
    "--sjs-article-font-x-large-letterSpacing": "0",
    "--sjs-article-font-x-large-lineHeight": "56px",
    "--sjs-article-font-x-large-paragraphIndent": "0px",
    "--sjs-article-font-x-large-textCase": "none",
    "--sjs-article-font-x-large-fontFamily": "Inter, sans-serif",
    "--sjs-article-font-x-large-fontSize": "48px",
    "--sjs-article-font-large-textDecoration": "none",
    "--sjs-article-font-large-fontWeight": "700",
    "--sjs-article-font-large-fontStyle": "normal",
    "--sjs-article-font-large-fontStretch": "normal",
    "--sjs-article-font-large-letterSpacing": "0",
    "--sjs-article-font-large-lineHeight": "40px",
    "--sjs-article-font-large-paragraphIndent": "0px",
    "--sjs-article-font-large-textCase": "none",
    "--sjs-article-font-large-fontFamily": "Inter, sans-serif",
    "--sjs-article-font-large-fontSize": "32px",
    "--sjs-article-font-medium-textDecoration": "none",
    "--sjs-article-font-medium-fontWeight": "700",
    "--sjs-article-font-medium-fontStyle": "normal",
    "--sjs-article-font-medium-fontStretch": "normal",
    "--sjs-article-font-medium-letterSpacing": "0",
    "--sjs-article-font-medium-lineHeight": "32px",
    "--sjs-article-font-medium-paragraphIndent": "0px",
    "--sjs-article-font-medium-textCase": "none",
    "--sjs-article-font-medium-fontFamily": "Inter, sans-serif",
    "--sjs-article-font-medium-fontSize": "24px",
    "--sjs-article-font-default-textDecoration": "none",
    "--sjs-article-font-default-fontWeight": "400",
    "--sjs-article-font-default-fontStyle": "normal",
    "--sjs-article-font-default-fontStretch": "normal",
    "--sjs-article-font-default-letterSpacing": "0",
    "--sjs-article-font-default-lineHeight": "28px",
    "--sjs-article-font-default-paragraphIndent": "0px",
    "--sjs-article-font-default-textCase": "none",
    "--sjs-article-font-default-fontFamily": "Inter, sans-serif",
    "--sjs-article-font-default-fontSize": "16px",
    "--sjs-article-font-small-textDecoration": "none",
    "--sjs-article-font-small-fontWeight": "400",
    "--sjs-article-font-small-fontStyle": "normal",
    "--sjs-article-font-small-fontStretch": "normal",
    "--sjs-article-font-small-letterSpacing": "0",
    "--sjs-article-font-small-lineHeight": "20px",
    "--sjs-article-font-small-paragraphIndent": "0px",
    "--sjs-article-font-small-textCase": "none",
    "--sjs-article-font-small-fontFamily": "Inter, sans-serif",
    "--sjs-article-font-small-fontSize": "14px"
  },
  headerView: "advanced"
};

// ================================================================
// TEMPLATES DE SONDAGES PRÉDÉFINIS
// ================================================================

export const surveyTemplates = [
  {
    id: 'satisfaction-client',
    name: 'Satisfaction Client',
    description: 'Évaluez la satisfaction de vos clients',
    icon: 'sentiment_satisfied',
    color: '#4CAF50',
    category: 'satisfaction',
    definition: {
      title: "Enquête de Satisfaction Client",
      description: "Nous aimerions connaître votre opinion sur notre service",
      pages: [
        {
          name: "page1",
          title: "Expérience globale",
          elements: [
            {
              type: "rating",
              name: "satisfaction_globale",
              title: "Comment évaluez-vous votre satisfaction globale ?",
              isRequired: true,
              rateMax: 5,
              rateDescriptions: {
                1: "Très insatisfait",
                2: "Insatisfait",
                3: "Neutre",
                4: "Satisfait",
                5: "Très satisfait"
              }
            },
            {
              type: "comment",
              name: "commentaire_satisfaction",
              title: "Qu'est-ce qui pourrait améliorer votre expérience ?",
              rows: 4
            }
          ]
        },
        {
          name: "page2",
          title: "Aspects spécifiques",
          elements: [
            {
              type: "matrix",
              name: "evaluation_aspects",
              title: "Veuillez évaluer les aspects suivants :",
              isRequired: true,
              columns: [
                { value: 1, text: "Très mauvais" },
                { value: 2, text: "Mauvais" },
                { value: 3, text: "Moyen" },
                { value: 4, text: "Bon" },
                { value: 5, text: "Excellent" }
              ],
              rows: [
                { value: "qualite", text: "Qualité du produit/service" },
                { value: "prix", text: "Rapport qualité-prix" },
                { value: "support", text: "Service client" },
                { value: "livraison", text: "Délai de livraison" }
              ]
            }
          ]
        }
      ],
      showProgressBar: "top",
      progressBarType: "questions",
      showQuestionNumbers: "on",
      completeText: "Envoyer",
      completedHtml: "<h3>Merci pour votre retour !</h3><p>Vos réponses nous aident à améliorer notre service.</p>"
    }
  },
  {
    id: 'nps',
    name: 'Net Promoter Score (NPS)',
    description: 'Mesurez la fidélité de vos clients',
    icon: 'loyalty',
    color: '#2196F3',
    category: 'marketing',
    definition: {
      title: "Évaluation NPS",
      pages: [
        {
          name: "page1",
          elements: [
            {
              type: "rating",
              name: "nps_score",
              title: "Sur une échelle de 0 à 10, quelle est la probabilité que vous recommandiez notre entreprise à un ami ou collègue ?",
              isRequired: true,
              rateMin: 0,
              rateMax: 10,
              minRateDescription: "Pas du tout probable",
              maxRateDescription: "Extrêmement probable"
            },
            {
              type: "comment",
              name: "nps_reason",
              title: "Qu'est-ce qui motive votre score ?",
              visibleIf: "{nps_score} notempty"
            }
          ]
        }
      ],
      showCompletedPage: true,
      completedHtml: "<h3>Merci pour votre évaluation !</h3>"
    }
  },
  {
    id: 'etude-marche',
    name: 'Étude de Marché',
    description: 'Explorez un nouveau marché ou produit',
    icon: 'store',
    color: '#FF9800',
    category: 'market_research',
    definition: {
      title: "Étude de Marché",
      pages: [
        {
          name: "demographics",
          title: "Informations démographiques",
          elements: [
            {
              type: "radiogroup",
              name: "age_group",
              title: "Quelle est votre tranche d'âge ?",
              isRequired: true,
              choices: [
                "Moins de 18 ans",
                "18-24 ans",
                "25-34 ans",
                "35-44 ans",
                "45-54 ans",
                "55-64 ans",
                "65 ans et plus"
              ]
            },
            {
              type: "radiogroup",
              name: "gender",
              title: "Quel est votre genre ?",
              choices: [
                "Homme",
                "Femme",
                "Autre",
                "Préfère ne pas répondre"
              ]
            },
            {
              type: "dropdown",
              name: "occupation",
              title: "Quelle est votre situation professionnelle ?",
              choices: [
                "Employé(e)",
                "Travailleur indépendant",
                "Étudiant(e)",
                "Retraité(e)",
                "Sans emploi",
                "Autre"
              ]
            }
          ]
        },
        {
          name: "consumption",
          title: "Habitudes de consommation",
          elements: [
            {
              type: "checkbox",
              name: "purchase_factors",
              title: "Quels facteurs influencent vos décisions d'achat ? (Cochez toutes les réponses applicables)",
              isRequired: true,
              choices: [
                "Prix",
                "Qualité",
                "Marque",
                "Recommandations",
                "Disponibilité",
                "Durabilité",
                "Service client"
              ]
            },
            {
              type: "radiogroup",
              name: "purchase_frequency",
              title: "À quelle fréquence achetez-vous ce type de produit ?",
              choices: [
                "Quotidiennement",
                "Hebdomadairement",
                "Mensuellement",
                "Trimestriellement",
                "Annuellement",
                "Jamais"
              ]
            }
          ]
        }
      ],
      showProgressBar: "bottom",
      goNextPageAutomatic: false,
      showNavigationButtons: true
    }
  },
  {
    id: 'feedback-employe',
    name: 'Feedback Employé',
    description: 'Évaluez le bien-être au travail',
    icon: 'groups',
    color: '#9C27B0',
    category: 'hr',
    definition: {
      title: "Enquête de Satisfaction des Employés",
      pages: [
        {
          name: "page1",
          title: "Environnement de travail",
          elements: [
            {
              type: "rating",
              name: "work_environment",
              title: "Comment évaluez-vous votre environnement de travail ?",
              isRequired: true,
              rateMax: 5
            },
            {
              type: "boolean",
              name: "remote_work",
              title: "Préférez-vous le télétravail ?",
              labelTrue: "Oui",
              labelFalse: "Non"
            }
          ]
        }
      ]
    }
  }
];

// ================================================================
// VALIDATION HELPERS
// ================================================================

export function validateSurveyDefinition(definition: any): boolean {
  if (!definition) return false;

  // Vérifier la structure de base
  if (!definition.pages || !Array.isArray(definition.pages)) return false;
  if (definition.pages.length === 0) return false;

  // Vérifier qu'il y a au moins une question
  let hasQuestions = false;
  for (const page of definition.pages) {
    if (page.elements && Array.isArray(page.elements) && page.elements.length > 0) {
      hasQuestions = true;
      break;
    }
  }

  return hasQuestions;
}

// ================================================================
// EXPORT DES TYPES DE QUESTIONS DISPONIBLES
// ================================================================

export const availableQuestionTypes = [
  { type: 'text', name: 'Texte simple', icon: 'short_text' },
  { type: 'radiogroup', name: 'Choix unique', icon: 'radio_button_checked' },
  { type: 'checkbox', name: 'Choix multiple', icon: 'check_box' },
  { type: 'dropdown', name: 'Liste déroulante', icon: 'arrow_drop_down' },
  { type: 'comment', name: 'Commentaire', icon: 'comment' },
  { type: 'rating', name: 'Évaluation', icon: 'star' },
  { type: 'ranking', name: 'Classement', icon: 'format_list_numbered' },
  { type: 'imagepicker', name: 'Sélecteur d\'images', icon: 'image' },
  { type: 'boolean', name: 'Oui/Non', icon: 'toggle_on' },
  { type: 'matrix', name: 'Matrice simple', icon: 'grid_on' },
  { type: 'matrixdropdown', name: 'Matrice déroulante', icon: 'table_chart' },
  { type: 'matrixdynamic', name: 'Matrice dynamique', icon: 'add_box' },
  { type: 'multipletext', name: 'Texte multiple', icon: 'text_fields' },
  { type: 'file', name: 'Téléchargement fichier', icon: 'upload_file' },
  { type: 'signaturepad', name: 'Signature', icon: 'draw' },
  { type: 'expression', name: 'Expression', icon: 'functions' },
  { type: 'html', name: 'HTML', icon: 'code' }
];
