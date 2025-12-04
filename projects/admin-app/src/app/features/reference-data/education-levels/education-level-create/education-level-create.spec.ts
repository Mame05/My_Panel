import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EducationLevelCreate } from './education-level-create';

describe('EducationLevelCreate', () => {
  let component: EducationLevelCreate;
  let fixture: ComponentFixture<EducationLevelCreate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EducationLevelCreate]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EducationLevelCreate);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
