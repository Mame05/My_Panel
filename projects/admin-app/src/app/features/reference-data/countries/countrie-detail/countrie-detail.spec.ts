import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CountrieDetail } from './countrie-detail';

describe('CountrieDetail', () => {
  let component: CountrieDetail;
  let fixture: ComponentFixture<CountrieDetail>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CountrieDetail]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CountrieDetail);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
