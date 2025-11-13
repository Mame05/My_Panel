import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EducationLevelEdit } from './education-level-edit';

describe('EducationLevelEdit', () => {
  let component: EducationLevelEdit;
  let fixture: ComponentFixture<EducationLevelEdit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EducationLevelEdit]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EducationLevelEdit);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
