import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetailsNodeComponent } from './details-node.component';

describe('DetailsNodeComponent', () => {
  let component: DetailsNodeComponent;
  let fixture: ComponentFixture<DetailsNodeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ DetailsNodeComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DetailsNodeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
