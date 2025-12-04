import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CityEdit } from './city-edit';

describe('CityEdit', () => {
  let component: CityEdit;
  let fixture: ComponentFixture<CityEdit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CityEdit]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CityEdit);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
