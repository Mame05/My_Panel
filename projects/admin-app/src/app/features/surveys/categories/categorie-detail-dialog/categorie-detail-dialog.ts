import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { Category } from 'shared-services/lib/reference-data/reference-data.service';


@Component({
  selector: 'app-categorie-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatChipsModule,
    MatCardModule
  ],
  templateUrl: './categorie-detail-dialog.html',
  styleUrls: ['./categorie-detail-dialog.scss']
})
export class CategorieDetailDialog {
  constructor(
    private router: Router,
    public dialogRef: MatDialogRef<CategorieDetailDialog>,
    @Inject(MAT_DIALOG_DATA) public data: Category
  ) {}

  getContrastColor(hexColor: string | undefined): string {
    if (!hexColor) return '#000000';
    
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#000000' : '#FFFFFF';
  }

  onEdit(): void {
    this.dialogRef.close({ action: 'edit', category: this.data });
    // Naviguer vers le formulaire
    this.router.navigate(['surveys/categories', this.data.id, 'edit']);
  }

}
