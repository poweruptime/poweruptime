import {DatePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  LOCALE_ID,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR} from '@angular/forms';

import {BrnMentionImports, HlmMentionImports} from '@dafnik/mention';
import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmTextareaImports} from '@spartan-ng/helm/textarea';

import {ShadowRender} from '@app/components';
import {Editor} from '@app/components/editor';

@Component({
  template: `
    @let _label = label();
    @let _html = html();

    <div class="flex flex-col gap-4">
      <div class="w-full space-y-2">
        <div class="flex items-end justify-between gap-4">
          @if (_html) {
            <span hlmLabel>{{ _label }}</span>
          } @else {
            <label [for]="id" hlmLabel>{{ _label }}</label>
          }
          @if (showReset() && !disableReset() && !isDisabled()) {
            <div class="flex justify-end">
              <button (click)="resetClick.emit()" hlmBtn size="xs" type="button" variant="ghost">
                <ng-icon name="bootstrapArrowCounterclockwise" />
                {{ 'notificationMethod.edit.template.reset' | transloco }}
              </button>
            </div>
          }
        </div>
        @if (_html) {
          <pu-editor
            [(ngModel)]="value"
            [disabled]="isDisabled()"
            [placeholder]="_label"
            [autocompleteVariables]="variableKeys" />
        } @else {
          <hlm-mention
            class="w-full"
            [(search)]="mentionFilter"
            [(value)]="value"
            [disabled]="isDisabled()">
            <textarea
              class="w-full"
              #mentionInput="brnMentionInput"
              [id]="id"
              [placeholder]="_label"
              rows="3"
              brnMentionInput
              brnMentionAnchor
              hlmTextarea></textarea>
            <div *hlmMentionPortal hlmMentionContent>
              <hlm-mention-empty>{{ 'general.noResults' | transloco }}</hlm-mention-empty>
              <div hlmMentionList>
                @for (option of filteredItems(); track option) {
                  <hlm-mention-item [value]="option.key">
                    {{ option.key }}
                  </hlm-mention-item>
                }
              </div>
            </div>
          </hlm-mention>
        }
      </div>

      <div class="bg-muted/40 rounded-lg border">
        <p class="text-muted-foreground border-b px-4 py-2 text-xs font-medium">
          {{ 'notificationMethod.edit.template.preview' | transloco }}
        </p>
        <div class="min-h-12 p-4 text-sm">
          @if (_html) {
            <pu-shadow-render [html]="preview()" />
          } @else {
            <div class="wrap-anywhere whitespace-pre-wrap">{{ preview() }}</div>
          }
        </div>
      </div>
    </div>
  `,
  selector: 'pu-notification-method-edit-template',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NotificationMethodEditTemplate),
      multi: true,
    },
  ],
  imports: [
    Editor,
    ShadowRender,
    FormsModule,
    TranslocoPipe,
    HlmButtonImports,
    NgIcon,
    HlmMentionImports,
    HlmLabelImports,
    BrnMentionImports,
    HlmTextareaImports,
  ],
})
export class NotificationMethodEditTemplate implements ControlValueAccessor {
  private readonly locale = inject(LOCALE_ID);
  private readonly dateFormat = new DatePipe(this.locale);
  private readonly document = inject(DOCUMENT);
  private readonly now = this.dateFormat.transform(new Date(), 'yyyy-MM-dd HH:mm:ss.SSS z (Z)');

  private static nextId = 0;
  protected readonly id = `template-${NotificationMethodEditTemplate.nextId++}`;

  label = input.required<string>();
  html = input(false, {transform: booleanAttribute});

  showReset = input(false, {transform: booleanAttribute});
  disableReset = input(false, {transform: booleanAttribute});
  resetClick = output();

  value = signal<string | null>('');
  isDisabled = signal(false);
  onChange?: (it: string | null) => void;

  readonly variables = [
    {key: 'monitorName', default: 'First monitor'},
    {key: 'status', default: '✅ UP'},
    {key: 'title', default: '200 - OK'},
    {key: 'pingMs', default: '420'},
    {key: 'checkStartedAt', default: this.now ?? ''},
    {key: 'message', default: 'Detailed message :)'},
    {key: 'checkResultLink', default: `https://${this.document.location.host}/m/1234/c/5678/logs`},
    {key: 'previousStatusLabel', default: 'Online'},
    {key: 'previousStatusDuration', default: '4d 20h 69m 12s'},
  ];

  readonly variableKeys = this.variables.map((it) => it.key);

  mentionFilter = signal('');
  filteredItems = computed(() => {
    const filter = this.mentionFilter().trim().toLowerCase();
    return this.variables.filter((it) => it.key.trim().toLowerCase().includes(filter)).sort();
  });

  preview = computed(() => {
    let value = this.value();
    if (!value) {
      return '';
    }

    this.variables.forEach((it) => (value = value!!.replaceAll('!' + it.key, it.default)));

    return value;
  });

  constructor() {
    effect(() => {
      this.onChange?.(this.value());
    });
  }

  writeValue(it: string): void {
    this.value.set(it);
  }
  registerOnChange(fn: (it: string | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(_: any): void {}
  setDisabledState?(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
