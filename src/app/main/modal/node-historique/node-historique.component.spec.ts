import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NodeHistoriqueComponent } from './node-historique.component';

describe('NodeHistoriqueComponent', () => {
  let component: NodeHistoriqueComponent;
  let fixture: ComponentFixture<NodeHistoriqueComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ NodeHistoriqueComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NodeHistoriqueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
