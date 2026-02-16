import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LangageSelectionComponent } from './langage-selection.component';

describe('LangageSelectionComponent', () => {
  let component: LangageSelectionComponent;
  let fixture: ComponentFixture<LangageSelectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ LangageSelectionComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LangageSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
