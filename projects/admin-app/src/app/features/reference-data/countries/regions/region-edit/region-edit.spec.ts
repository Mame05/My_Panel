import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RegionEdit } from './region-edit';

describe('RegionEdit', () => {
  let component: RegionEdit;
  let fixture: ComponentFixture<RegionEdit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegionEdit]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegionEdit);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
