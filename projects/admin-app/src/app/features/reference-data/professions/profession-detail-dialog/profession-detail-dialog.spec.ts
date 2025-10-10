import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProfessionDetailDialog } from './profession-detail-dialog';

describe('ProfessionDetailDialog', () => {
  let component: ProfessionDetailDialog;
  let fixture: ComponentFixture<ProfessionDetailDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfessionDetailDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProfessionDetailDialog);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
