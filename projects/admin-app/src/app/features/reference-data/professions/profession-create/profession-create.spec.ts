import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProfessionCreate } from './profession-create';

describe('ProfessionCreate', () => {
  let component: ProfessionCreate;
  let fixture: ComponentFixture<ProfessionCreate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfessionCreate]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProfessionCreate);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
