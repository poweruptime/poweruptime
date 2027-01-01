import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injectable,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';

import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';

import {SettingsCard} from './settings-card';

@Injectable()
class FormSections {
  private readonly all = signal<FormSection[]>([]);

  readonly sections = computed(() =>
    // Sections that appear later are not registered in the order of the page
    [...this.all()].sort((a, b) =>
      a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    ),
  );

  add(section: FormSection) {
    this.all.update((it) => [...it, section]);
  }
  remove(section: FormSection) {
    this.all.update((it) => it.filter((other) => other !== section));
  }
}

/** One topic of a long form, listed in the navigation of the `pu-form-layout` around it */
@Component({
  template: `
    <pu-settings-card
      [title]="title()"
      [description]="description()"
      [icon]="icon()"
      [destructive]="destructive()">
      <ng-content />
      <ng-content select="[action]" ngProjectAs="[action]" />
    </pu-settings-card>
  `,
  selector: 'pu-form-section',
  host: {class: 'block scroll-mt-(--sticky-top,--spacing(4))'},
  imports: [SettingsCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormSection {
  readonly title = input.required<string>();
  readonly description = input<string>();
  /** Shorter title for the navigation */
  readonly navTitle = input<string>();
  readonly icon = input.required<string>();
  readonly destructive = input(false, {transform: booleanAttribute});

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const sections = inject(FormSections);
    afterNextRender(() => sections.add(this));
    inject(DestroyRef).onDestroy(() => sections.remove(this));
  }
}

/** A long form: its `pu-form-section`s and a navigation that follows while scrolling */
@Component({
  template: `
    <div class="grid grid-cols-1 gap-10 @4xl:grid-cols-[12rem_minmax(0,1fr)]">
      <nav
        class="sticky top-(--sticky-top,--spacing(4)) hidden flex-col gap-1 self-start p-1 @4xl:flex"
        [attr.aria-label]="label()">
        @for (section of sections(); track section) {
          <button
            class="text-muted-foreground aria-[current=true]:bg-muted aria-[current=true]:text-foreground h-auto min-h-9 justify-start py-1.5 text-start whitespace-normal"
            [attr.aria-current]="section === active() ? 'true' : null"
            (click)="open(section)"
            hlmBtn
            type="button"
            variant="ghost">
            <ng-icon
              class="text-[length:--spacing(4)]"
              [class.text-destructive]="section.destructive()"
              [name]="section.icon()" />
            {{ section.navTitle() ?? section.title() }}
          </button>
        }
      </nav>
      <div class="grid min-w-0 grid-cols-1 content-start gap-6"><ng-content /></div>
    </div>
  `,
  selector: 'pu-form-layout',
  host: {class: 'block @container'},
  providers: [FormSections],
  imports: [NgIcon, HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormLayout {
  readonly label = input.required<string>();

  protected readonly sections = inject(FormSections).sections;
  private readonly current = signal<FormSection | undefined>(undefined);
  protected readonly active = computed(() => {
    const current = this.current();
    return current && this.sections().includes(current) ? current : this.sections()[0];
  });
  /** A short last section never reaches the top, so a click decides until the user scrolls again */
  private pinnedUntil = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Scroll events of areas inside of the page do not bubble
      const follow = () => this.follow();
      document.addEventListener('scroll', follow, {capture: true, passive: true});
      destroyRef.onDestroy(() => document.removeEventListener('scroll', follow, {capture: true}));
    });
  }

  protected open(section: FormSection) {
    this.current.set(section);
    this.pinnedUntil = Date.now() + 1000;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.element.scrollIntoView({behavior: reduced ? 'auto' : 'smooth', block: 'start'});
  }

  private follow() {
    if (Date.now() < this.pinnedUntil) return;
    // The section that covers the upper third of the window
    const line = window.innerHeight / 3;
    this.current.set(
      [...this.sections()].reverse().find((it) => it.element.getBoundingClientRect().top <= line),
    );
  }
}
