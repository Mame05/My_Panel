import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CategorieDetailDialog } from './categorie-detail-dialog';

describe('CategorieDetailDialog', () => {
  let component: CategorieDetailDialog;
  let fixture: ComponentFixture<CategorieDetailDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategorieDetailDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CategorieDetailDialog);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
