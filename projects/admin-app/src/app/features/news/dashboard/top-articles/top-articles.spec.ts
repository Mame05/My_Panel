import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TopArticles } from './top-articles';

describe('TopArticles', () => {
  let component: TopArticles;
  let fixture: ComponentFixture<TopArticles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopArticles]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TopArticles);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
