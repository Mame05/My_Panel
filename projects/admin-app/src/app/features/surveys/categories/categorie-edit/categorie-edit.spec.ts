import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CategorieEdit } from './categorie-edit';

describe('CategorieEdit', () => {
  let component: CategorieEdit;
  let fixture: ComponentFixture<CategorieEdit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategorieEdit]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CategorieEdit);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
