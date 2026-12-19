import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from 'vitest-axe';
import { DemoUi } from './demo-ui';

describe('DemoUi', () => {
  let fixture: ComponentFixture<DemoUi>;
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DemoUi],
    }).compileComponents();

    fixture = TestBed.createComponent(DemoUi);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the default name', () => {
    expect(host.textContent.trim()).toBe('demo-ui works!');
  });

  it('renders the name input', async () => {
    fixture.componentRef.setInput('name', 'Ada');
    await fixture.whenStable();
    expect(host.textContent.trim()).toBe('Ada works!');
  });

  it('has no axe violations', async () => {
    expect(await axe(host)).toHaveNoViolations();
  });
});
