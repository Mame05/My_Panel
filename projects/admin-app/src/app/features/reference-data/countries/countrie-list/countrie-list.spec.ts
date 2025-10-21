import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CountrieList } from './countrie-list';

describe('CountrieList', () => {
  let component: CountrieList;
  let fixture: ComponentFixture<CountrieList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CountrieList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CountrieList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
