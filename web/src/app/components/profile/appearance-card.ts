import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';

import {TranslocoPipe, TranslocoService} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmToggleGroupImports} from '@spartan-ng/helm/toggle-group';
import {ThemeService} from 'dfx-theme';

import {SettingsCard} from '@app/components/settings';
import {themeOptions} from '@app/util';

interface Language {
  id: string;
  label: string;
}

/** Applies at once and only to this browser, so there is nothing to save */
@Component({
  template: `
    <pu-settings-card
      [title]="'profile.appearance.title' | transloco"
      [description]="'profile.appearance.description' | transloco"
      icon="bootstrapPaintBucket">
      <div class="grid max-w-2xl gap-6 sm:grid-cols-2">
        <hlm-field>
          <span id="theme-label" hlmFieldTitle>{{ 'general.theme' | transloco }}</span>
          <hlm-toggle-group
            class="w-full"
            [value]="themeService.theme()"
            [nullable]="false"
            (valueChange)="setTheme($event)"
            aria-labelledby="theme-label"
            type="single"
            variant="outline">
            <!-- t(general.themes.system, general.themes.light, general.themes.dark) -->
            @for (theme of themes; track theme.value) {
              <button class="flex-1" [value]="theme.value" hlmToggleGroupItem type="button">
                <ng-icon class="text-[length:--spacing(4)]" [name]="theme.icon" />
                {{ 'general.themes.' + theme.value | transloco }}
              </button>
            }
          </hlm-toggle-group>
        </hlm-field>
        <hlm-field>
          <label for="language" hlmFieldLabel>{{ 'general.language' | transloco }}</label>
          <hlm-select
            [itemToString]="languageLabel"
            [value]="language()"
            (valueChange)="setLanguage($event)">
            <hlm-select-trigger class="w-full" buttonId="language">
              <hlm-select-value />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (language of languages; track language.id) {
                <hlm-select-item [value]="language.id">{{ language.label }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
        </hlm-field>
      </div>
    </pu-settings-card>
  `,
  selector: 'pu-appearance-card',
  imports: [
    TranslocoPipe,
    NgIcon,
    SettingsCard,
    HlmFieldImports,
    HlmSelectImports,
    HlmToggleGroupImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppearanceCard {
  private readonly transloco = inject(TranslocoService);
  protected readonly themeService = inject(ThemeService);

  protected readonly themes = themeOptions;
  protected readonly languages = this.transloco.getAvailableLangs() as Language[];
  protected readonly language = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });

  protected readonly languageLabel = (id: string) =>
    this.languages.find((it) => it.id === id)?.label ?? id;

  protected setTheme(value: unknown) {
    const theme = this.themes.find((it) => it.value === value);
    if (theme) this.themeService.setTheme(theme.value);
  }

  protected setLanguage(id: string | null | undefined) {
    if (id) this.transloco.setActiveLang(id);
  }
}
