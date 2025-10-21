import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CountrieDetailDialog } from './countrie-detail-dialog';

describe('CountrieDetailDialog', () => {
  let component: CountrieDetailDialog;
  let fixture: ComponentFixture<CountrieDetailDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CountrieDetailDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CountrieDetailDialog);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
