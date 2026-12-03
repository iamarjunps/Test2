import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JournalStatsPage } from './journal-stats.page';

describe('JournalStatsPage', () => {
  let component: JournalStatsPage;
  let fixture: ComponentFixture<JournalStatsPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(JournalStatsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
