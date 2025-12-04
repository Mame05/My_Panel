import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { EducationLevel } from 'shared-services/lib/reference-data/reference-data.service';

@Component({
  selector: 'app-education-level-detail-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule
  ],
  templateUrl: './education-level-detail-dialog.html',
  styleUrl: './education-level-detail-dialog.scss'
})
export class EducationLevelDetailDialog {
  constructor(
    @Inject(MAT_DIALOG_DATA) public level: EducationLevel,
    private router: Router,
    private dialogRef: MatDialogRef<EducationLevelDetailDialog>
  ) {}

  onEdit(): void {
    this.dialogRef.close({ action: 'edit', level: this.level });
    // Naviguer vers le formulaire
    this.router.navigate(['reference-data/education-levels', this.level.id, 'edit']);
  }
  close(): void {
    this.dialogRef.close();
  }

}
