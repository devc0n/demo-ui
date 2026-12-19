import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { DemoUi } from './demo-ui';

describe('DemoUi', () => {
  let component: DemoUi;
  let fixture: ComponentFixture<DemoUi>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DemoUi],
    }).compileComponents();

    fixture = TestBed.createComponent(DemoUi);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('has no axe violations', async () => {
    expect(await axe(fixture.nativeElement as HTMLElement)).toHaveNoViolations();
  });
});
