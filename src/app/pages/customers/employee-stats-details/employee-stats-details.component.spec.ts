import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeStatsDetailsComponent } from './employee-stats-details.component';

describe('EmployeeStatsDetailsComponent', () => {
  let component: EmployeeStatsDetailsComponent;
  let fixture: ComponentFixture<EmployeeStatsDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeStatsDetailsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(EmployeeStatsDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
