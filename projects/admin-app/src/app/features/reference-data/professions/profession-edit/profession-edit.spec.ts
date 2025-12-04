import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProfessionEdit } from './profession-edit';

describe('ProfessionEdit', () => {
  let component: ProfessionEdit;
  let fixture: ComponentFixture<ProfessionEdit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfessionEdit]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProfessionEdit);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
