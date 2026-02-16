import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EliminationNodeComponent } from './elimination-node.component';

describe('EliminationNodeComponent', () => {
  let component: EliminationNodeComponent;
  let fixture: ComponentFixture<EliminationNodeComponent>;

  
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ EliminationNodeComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EliminationNodeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
