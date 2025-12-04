import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CityCreate } from './city-create';

describe('CityCreate', () => {
  let component: CityCreate;
  let fixture: ComponentFixture<CityCreate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CityCreate]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CityCreate);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
