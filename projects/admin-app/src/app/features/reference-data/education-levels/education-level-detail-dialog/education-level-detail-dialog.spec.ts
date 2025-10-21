import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EducationLevelDetailDialog } from './education-level-detail-dialog';

describe('EducationLevelDetailDialog', () => {
  let component: EducationLevelDetailDialog;
  let fixture: ComponentFixture<EducationLevelDetailDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EducationLevelDetailDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EducationLevelDetailDialog);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
