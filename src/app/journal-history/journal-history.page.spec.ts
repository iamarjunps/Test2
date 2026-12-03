import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JournalHistoryPage } from './journal-history.page';

describe('JournalHistoryPage', () => {
  let component: JournalHistoryPage;
  let fixture: ComponentFixture<JournalHistoryPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(JournalHistoryPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
