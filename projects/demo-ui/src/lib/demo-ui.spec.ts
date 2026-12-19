import { ComponentFixture, TestBed } from '@angular/core/testing';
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

  it('renders the default name', () => {
    expect((fixture.nativeElement as HTMLElement).textContent.trim()).toBe('demo-ui works!');
  });
});
