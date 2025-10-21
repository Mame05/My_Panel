import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EducationLevelList } from './education-level-list';

describe('EducationLevelList', () => {
  let component: EducationLevelList;
  let fixture: ComponentFixture<EducationLevelList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EducationLevelList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EducationLevelList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
