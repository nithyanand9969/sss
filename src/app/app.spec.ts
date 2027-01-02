import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from './app.routes';
import { ContactPage } from './contact';
import { ProductsPage } from './products';
import { HomePage } from './home';
import { App } from './app';
import { vi } from 'vitest';

describe('App', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    })
      .compileComponents();
  });

  it('opens the mobile menu and dismisses it on Escape, outside click and navigation', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector<HTMLButtonElement>('.menu-toggle')!;
    const menu = root.querySelector<HTMLElement>('#primary-menu')!;
    const open = () => {
      toggle.click();
      fixture.detectChanges();
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      expect(menu.classList.contains('open')).toBe(true);
    };
    expect(menu.querySelectorAll('a')).toHaveLength(5);
    open();
    menu.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    fixture.detectChanges();
    expect(document.activeElement).toBe(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    open();
    root.querySelector<HTMLElement>('.menu-shade')!.click();
    fixture.detectChanges();
    expect(menu.classList.contains('open')).toBe(false);
    open();
    menu.querySelector('a')!.click();
    fixture.detectChanges();
    expect(root.querySelector('.menu-shade')).toBeNull();
  });

  it('navigates to Services when its header link is selected', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector<HTMLButtonElement>('.menu-toggle')!;

    toggle.click();
    fixture.detectChanges();
    root.querySelector<HTMLAnchorElement>('#primary-menu a[href="/services"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/services');
    expect(root.querySelector('main h1')?.textContent).toContain('Marine Services');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('filters instruments and adds the selected model to an enquiry', () => {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const search = root.querySelector<HTMLInputElement>('input[type=search]')!;
    vi.useFakeTimers();
    search.value = 'gx';
    search.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(150);
    search.value = 'gx-3r pro';
    search.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(249);
    fixture.detectChanges();
    expect(root.querySelectorAll('.instrument').length).toBeGreaterThan(1);
    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    const results = root.querySelectorAll<HTMLAnchorElement>('.instrument');
    expect(results.length).toBe(1);
    expect(results[0].getAttribute('href')).toContain('product=Riken%20Keiki%20GX-3R%20Pro');
    const filters = root.querySelectorAll<HTMLButtonElement>('.filters button');
    filters[1].click();
    fixture.detectChanges();
    expect(search.value).toBe('');
    expect(root.querySelector('.instrument')?.textContent).toContain('UTI gauges');
    filters[2].click();
    fixture.detectChanges();
    expect(root.querySelector('.instrument')?.textContent).toContain('Gas canisters');
  });

  it('opens separate pages and carries the selected product into the enquiry', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const root = fixture.nativeElement as HTMLElement;
    for (const path of ['/', '/services', '/about', '/products?category=UTI']) {
      await router.navigateByUrl(path);
      fixture.detectChanges();
      expect(root.querySelectorAll('main h1').length).toBe(1);
      expect(root.querySelector('form')).toBeNull();
    }
    await fixture.whenStable();
    expect(root.querySelector('nav [aria-current="page"]')?.textContent).toBe('Products');
    const link = root.querySelector<HTMLAnchorElement>('.instrument')!;
    expect(link.textContent).toContain('UTI gauges');
    await router.navigateByUrl(link.getAttribute('href')!);
    fixture.detectChanges();
    expect(root.querySelector<HTMLTextAreaElement>('#message')!.value).toContain('UTI gauges');
    expect(root.querySelector<HTMLSelectElement>('#category')!.value).toBe('Calibration & Instrumentation');
  });

  it('shows progress, sends once and clears the success toast', async () => {
    const fixture = TestBed.createComponent(ContactPage);
    fixture.detectChanges();
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    vi.spyOn(form, 'reportValidity').mockReturnValue(true);
    let resolveResponse!: (response: Response) => void;
    const request = vi.fn(() => new Promise<Response>(resolve => { resolveResponse = resolve; }));
    vi.stubGlobal('fetch', request);
    vi.useFakeTimers();
    form.dispatchEvent(new Event('submit'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(request).toHaveBeenCalledTimes(1);
    expect(form.querySelector('button:disabled .send-spinner')).toBeTruthy();
    resolveResponse(Response.json({saved: true, mailed: true}));
    await vi.advanceTimersByTimeAsync(1);
    fixture.detectChanges();
    expect(form.querySelector('.send-spinner')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-kind="success"]')).toBeTruthy();
    vi.advanceTimersByTime(6500);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.enquiry-toast')).toBeNull();
  });

  it('offers a WhatsApp chat beside the contact enquiry button', () => {
    const fixture = TestBed.createComponent(ContactPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const link = root.querySelector<HTMLAnchorElement>('.whatsapp-square')!;

    expect(link.href).toContain('https://wa.me/918530911502');
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');
    expect(link.getAttribute('aria-label')).toContain('WhatsApp');
    expect(link.closest('.contact-form-actions')?.querySelector('.submit-btn')).toBeTruthy();
  });

  it('shows a dismissible alert on failure and preserves the enquiry', async () => {
    const fixture = TestBed.createComponent(ContactPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const form = root.querySelector('form')!;
    vi.spyOn(form, 'reportValidity').mockReturnValue(true);
    const message = form.querySelector('textarea')!;
    message.value = 'Equipment enquiry';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Offline')));
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(message.value).toBe('Equipment enquiry');
    expect(root.querySelector('[role=alert]')).toBeTruthy();
    root.querySelector<HTMLButtonElement>('.enquiry-toast button')!.click();
    fixture.detectChanges();
    expect(root.querySelector('.enquiry-toast')).toBeNull();
  });

  it('links the landing page to all sections and product categories', async () => {
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const links = Array.from(root.querySelectorAll('a'), a => a.getAttribute('href'));
    for (const path of ['/services', '/about', '/products', '/contact', '/products?category=UTI', '/products#equipment']) {
      expect(links).toContain(path);
    }
    const reachActions = root.querySelector('.reach .actions')!;
    const whatsappLink = reachActions.querySelector<HTMLAnchorElement>('.whatsapp-square')!;
    const enquiryLink = reachActions.querySelector<HTMLAnchorElement>('a.btn')!;
    expect(whatsappLink.href).toContain('https://wa.me/918530911502');
    expect(whatsappLink.compareDocumentPosition(enquiryLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(root.querySelectorAll('section').length).toBe(5);
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent?.trim()).toBe('Marine Safety Equipment & Services');
  });
});
