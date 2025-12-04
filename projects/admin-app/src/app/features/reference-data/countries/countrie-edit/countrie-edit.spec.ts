import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CountrieEdit } from './countrie-edit';

describe('CountrieEdit', () => {
  let component: CountrieEdit;
  let fixture: ComponentFixture<CountrieEdit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CountrieEdit]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CountrieEdit);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
