import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminNewsService, Articles } from '../../services/admin-news.service';
import { ActivatedRoute, Router } from '@angular/router';
import { Category, CategoryService } from '../../services/category.service';
import { CommonModule } from '@angular/common';
import { HttpEventType } from '@angular/common/http';
import { Editor, NgxEditorModule, Toolbar } from 'ngx-editor';
import { TagInputModule } from 'ngx-chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import Swal from 'sweetalert2';


@Component({
  selector: 'app-article-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    NgxEditorModule,
    TagInputModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatChipsModule 
  ],
  templateUrl: './article-form.html',
  styleUrl: './article-form.scss',
})
export class ArticleForm implements OnInit, OnDestroy {
  articleId?: number;
  form!: FormGroup;
  editor!: Editor;
  isEditing = false;
  preview?: string;
  categories: Category[] = [];
  uploading = false;
  uploadProgress = 0;
  coverUrl?: string | null;
  coverPublicId?: string | null;

  // Configuration de l'éditeur
  toolbar: Toolbar = [
    ['bold', 'italic', 'underline', 'strike'],
    ['blockquote', 'code'],
    ['ordered_list', 'bullet_list'],
    [{ heading: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] }],
    ['link', 'image'],
    ['text_color', 'background_color'],
    ['align_left', 'align_center', 'align_right', 'align_justify'],
  ];

  statusOptions = [
    { value: 'draft', label: 'Brouillon', icon: 'edit_note', color: 'gray' },
    { value: 'review', label: 'En révision', icon: 'rate_review', color: 'orange' },
    { value: 'published', label: 'Publié', icon: 'check_circle', color: 'green' }
  ];

  constructor(
    private fb: FormBuilder,
    private articleService: AdminNewsService,
    private categoryService: CategoryService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.editor = new Editor();
    this.initForm();
    this.loadCategories();

    // Récupérer l'ID depuis la route
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.articleId = +params['id']; // Convertir en number
        this.isEditing = true;
      }
    });

    // Auto-génération du slug à partir du titre
    this.form.get('title')?.valueChanges.subscribe(title => {
      if (!this.isEditing) {
        const slug = this.generateSlug(title);
        this.form.patchValue({ slug }, { emitEvent: false });
      }
    }); 
  }
  ngOnDestroy(): void {
    this.editor.destroy();
  }

  private initForm() {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]],
      slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)]],
      excerpt: ['', [Validators.maxLength(500)]],
      content: ['', Validators.required],
      category: ['', Validators.required],
      tags: [[]],
      status: ['draft', Validators.required],
      featured: [false],
      published_at: [null]
    });
  }

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  private loadCategories() {
    this.categoryService.getCategories().subscribe(res => {
      if (res.success){
         this.categories = res.data;
         // Si on est en édition, charger l'article APRÈS que les catégories soient chargées
         if (this.isEditing && this.articleId) {
           this.loadArticle(this.articleId);
         }
      }
    });
  }

  private loadArticle(id: number) {
    this.articleService.findByIdAdmin(id).subscribe(res => {
      if (res.success) {
        const data = res.data;
        this.form.patchValue({
          title: data.title,
          slug: data.slug,
          excerpt: data.excerpt,
          content: data.content,
          category: data.category || null,
          tags: data.tags || [],
          status: data.status,
          featured: data.featured,
          published_at: data.published_at
        });
        
        if (data.cover_image_url) {
          this.coverUrl = data.cover_image_url;
          this.coverPublicId = data.cover_image_public_id;
          this.preview = data.cover_image_url;
        }
      }
    });

  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (!file) return;

    // Validation du fichier
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    if (!validTypes.includes(file.type)) {
      alert('Format non supporté. Utilisez JPG, PNG ou WEBP.');
      return;
    }

    if (file.size > maxSize) {
      alert('Fichier trop volumineux. Maximum 5MB.');
      return;
    }

    // Preview locale
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.preview = e.target.result;
    };
    reader.readAsDataURL(file);

    // Upload
    this.uploading = true;
    this.uploadProgress = 0;

    this.articleService.uploadCover(file).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress) {
          this.uploadProgress = Math.round((event.loaded / (event.total || 1)) * 100);
        } else if (event.type === HttpEventType.Response) {
          this.uploading = false;
          if (event.body?.success) {
            this.coverUrl = event.body.data.url;
            this.coverPublicId = event.body.data.publicId;
          }
        }
      },
      error: () => {
        this.uploading = false;
        alert('Erreur lors de l\'upload de l\'image');
      }
    });
  }

  removeCover() {
    if (!this.coverPublicId) {
      this.preview = undefined;
      this.coverUrl = null;
      return;
    }

    if (confirm('Voulez-vous vraiment supprimer cette image ?')) {
      this.articleService.deleteCover(this.coverPublicId).subscribe(res => {
        if (res.success) {
          this.coverUrl = null;
          this.coverPublicId = null;
          this.preview = undefined;
        }
      });
    }
  }

  submit() {
    if (this.form.invalid) {
      Object.keys(this.form.controls).forEach(key => {
        this.form.get(key)?.markAsTouched();
      });
      return;
    }

    const formValue = this.form.value;

    // Gestion de published_at
    if (formValue.status === 'published' && !formValue.published_at) {
      formValue.published_at = new Date().toISOString();
    }  else if (formValue.status !== 'published') {
    formValue.published_at = null;
    }
    // Préparer le payload
    const payload: Articles = {
      title: formValue.title,
      slug: formValue.slug,
      excerpt: formValue.excerpt || null,
      content: formValue.content,
      // Envoyer la catégorie comme string (nom ou slug)
       category: typeof formValue.category === 'string'
            ? formValue.category
            : formValue.category?.slug || formValue.category?.name || '',
      tags: Array.isArray(formValue.tags) ? formValue.tags : [],
      status: formValue.status,
      featured: formValue.featured,
      cover_image_url: this.coverUrl || null,
      cover_image_public_id: this.coverPublicId || null
    };
    console.log('Payload envoyé:', payload);

    const request = this.isEditing && this.articleId
      ? this.articleService.updateArticle(this.articleId, payload)
      : this.articleService.createArticle(payload);

    request.subscribe({
      next: (res) => {
        console.log('Réponse serveur:', res);
        if (res.success) {
          Swal.fire({
          icon: 'success',
          title: this.isEditing ? 'Article mis à jour !' : 'Article créé !',
          text: this.isEditing
            ? 'Les modifications ont été enregistrées.'
            : 'Votre nouvel article a été ajouté avec succès.',
          timer: 2000,
          showConfirmButton: false
        });

        setTimeout(() => {
          this.router.navigate(['/news/articles']);
        }, 2000);
        } 
      },
      error: () => {
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: "Une erreur est survenue lors de l'enregistrement.",
        confirmButtonText: 'OK'
      });
    }
    });
  }

  cancel() {
    if (this.form.dirty) {
      Swal.fire({
      title: 'Annuler les modifications ?',
      text: 'Les changements non sauvegardés seront perdus.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, annuler',
      cancelButtonText: 'Continuer l\'édition'
    }).then((result) => {
      if (result.isConfirmed) {
        this.router.navigate(['/news/articles']);
      }
    });
    } else {
      this.router.navigate(['/news/articles']);
    }
  }

  // Helpers pour le template
  getError(fieldName: string): string {
    const control = this.form.get(fieldName);
    if (!control || !control.errors || !control.touched) return '';

    if (control.errors['required']) return 'Ce champ est requis';
    if (control.errors['minlength']) return `Minimum ${control.errors['minlength'].requiredLength} caractères`;
    if (control.errors['maxlength']) return `Maximum ${control.errors['maxlength'].requiredLength} caractères`;
    if (control.errors['pattern']) return 'Format invalide';

    return '';
  }
}
