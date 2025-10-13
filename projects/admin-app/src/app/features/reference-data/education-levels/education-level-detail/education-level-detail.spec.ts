import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EducationLevelDetail } from './education-level-detail';

describe('EducationLevelDetail', () => {
  let component: EducationLevelDetail;
  let fixture: ComponentFixture<EducationLevelDetail>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EducationLevelDetail]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EducationLevelDetail);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
