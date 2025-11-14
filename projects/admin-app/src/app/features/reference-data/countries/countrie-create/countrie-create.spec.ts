import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CountrieCreate } from './countrie-create';

describe('CountrieCreate', () => {
  let component: CountrieCreate;
  let fixture: ComponentFixture<CountrieCreate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CountrieCreate]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CountrieCreate);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
