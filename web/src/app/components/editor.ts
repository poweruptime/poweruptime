import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import {ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR} from '@angular/forms';

import {EditorComponent, TINYMCE_SCRIPT_SRC} from '@tinymce/tinymce-angular';
import {ThemeService} from 'dfx-theme';

@Component({
  selector: 'pu-editor',
  template: `
    <editor
      [disabled]="isDisabled()"
      [init]="init()"
      [ngModel]="value()"
      (ngModelChange)="change($event)"
      licenseKey="gpl" />
  `,
  providers: [
    {provide: TINYMCE_SCRIPT_SRC, useValue: 'tinymce/tinymce.min.js'},
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => Editor),
      multi: true,
    },
  ],
  imports: [EditorComponent, FormsModule],
  host: {
    // The height of `min_height`, so that the page does not move under the pointer once the editor is loaded
    '[class]': "compact() ? 'block min-h-[180px]' : ''",
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Editor implements ControlValueAccessor {
  private themeService = inject(ThemeService);

  placeholder = input<string>('');
  autocompleteVariables = input<string[]>();
  /** Lower and with fewer tools, for forms with other fields */
  compact = input(false);

  init = computed(() => {
    const currentTheme = this.themeService.resolvedTheme();
    const autocompleteVariables = this.autocompleteVariables();
    return {
      selector: 'textarea',
      placeholder: this.placeholder(),
      base_url: '/tinymce', // Root for resources
      suffix: '.min', // Suffix to use when loading resources
      plugins: 'advlist link image lists wordcount table searchreplace emoticons autoresize',
      toolbar: this.compact()
        ? 'bold italic underline | bullist numlist | link image table emoticons | styles'
        : 'undo redo | styles | bold italic underline strikethrough | ' +
          'alignleft aligncenter alignright alignjustify | bullist numlist | ' +
          'outdent indent | link image table emoticons',
      // It starts with 400 otherwise, until it is resized to its content
      height: this.compact() ? 180 : undefined,
      min_height: this.compact() ? 180 : undefined,
      max_height: 700,
      menubar: this.compact() ? false : 'edit insert format table',
      skin: currentTheme === 'dark' ? 'oxide-dark' : 'oxide',
      content_css: currentTheme === 'dark' ? 'dark' : 'default',
      menu: {
        format: {
          title: 'Format',
          items:
            'bold italic underline strikethrough superscript subscript codeformat | styles blocks fontsize align lineheight | forecolor backcolor | language | removeformat',
        },
      },
      setup: (editor) => {
        if (!autocompleteVariables) {
          return;
        }

        const onAction = (autocompleteApi: any, rng: Range, value: string) => {
          editor.selection.setRng(rng);
          editor.insertContent(value);
          autocompleteApi.hide();
        };

        const getMatchedChars = (pattern: string) =>
          autocompleteVariables.filter((item) => item.includes(pattern) && item !== pattern);

        editor.ui.registry.addAutocompleter('variables', {
          trigger: '!',
          minChars: 0,
          highlightOn: ['char_name'],
          columns: 1,
          onAction,
          fetch: (pattern) =>
            new Promise((resolve) => {
              const items = getMatchedChars(pattern).map((item) => ({
                type: 'cardmenuitem' as const,
                value: `!${item}`,
                label: item,
                items: [
                  {
                    type: 'cardcontainer' as const,
                    direction: 'vertical' as const,
                    items: [
                      {
                        type: 'cardtext' as const,
                        text: item,
                        name: 'char_name',
                      },
                    ],
                  },
                ],
              }));
              resolve(items);
            }),
        });
      },
    } satisfies EditorComponent['init'];
  });

  value = signal<string | null>(null);
  isDisabled = signal(false);
  onChange?: (it: string | null) => void;

  /** At once, because the editor may be replaced right after the last key */
  protected change(it: string | null) {
    this.value.set(it);
    this.onChange?.(it);
  }

  writeValue(it: string): void {
    this.value.set(it);
  }
  registerOnChange(fn: (it: string | null) => void): void {
    this.onChange = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
  registerOnTouched(_: unknown): void {}
}
