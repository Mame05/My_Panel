import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProfessionList } from './profession-list';

describe('ProfessionList', () => {
  let component: ProfessionList;
  let fixture: ComponentFixture<ProfessionList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfessionList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProfessionList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
