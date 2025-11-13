import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { Profession } from 'shared-services/lib/reference-data/reference-data.service';

@Component({
  selector: 'app-profession-detail-dialog',
  standalone:true,
  imports: [MatIconModule, MatDialogModule],
  templateUrl: './profession-detail-dialog.html',
  styleUrl: './profession-detail-dialog.scss'
})
export class ProfessionDetailDialog {

  constructor(
    private router: Router,
    public dialogRef: MatDialogRef<ProfessionDetailDialog>,
    @Inject(MAT_DIALOG_DATA) public profession: Profession
  ) {}

  onEdit(): void {
    this.dialogRef.close({ action: 'edit', profession: this.profession });
    // Naviguer vers le formulaire
    this.router.navigate(['reference-data/professions', this.profession.id, 'edit']);
  }
  close() {
    this.dialogRef.close();
  }

}
