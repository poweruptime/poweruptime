import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmDialogService} from '@spartan-ng/helm/dialog';
import {HlmSidebarImports} from '@spartan-ng/helm/sidebar';

import {IsSystemAdmin} from '@app/directives';

import {HelpDialog} from '../_dialog/help-dialog';

@Component({
  template: `
    <hlm-sidebar-group>
      <ul hlmSidebarMenu>
        <li *isSystemAdmin hlmSidebarMenuItem>
          @let instanceSettings = 'nav.instanceSettings' | transloco;
          <a
            #rla="routerLinkActive"
            [isActive]="rla.isActive"
            [tooltip]="instanceSettings"
            ariaCurrentWhenActive="page"
            hlmSidebarMenuButton
            routerLink="/settings"
            routerLinkActive>
            <ng-icon name="bootstrapBuildingGear" />
            <span>{{ instanceSettings }}</span>
          </a>
        </li>
        <li hlmSidebarMenuItem>
          @let help = 'general.help' | transloco;
          <button [tooltip]="help" (click)="openHelp()" type="button" hlmSidebarMenuButton>
            <ng-icon name="bootstrapQuestionCircle" />
            <span>{{ help }}</span>
          </button>
        </li>
        <li hlmSidebarMenuItem>
          @let feedback = 'nav.feedback' | transloco;
          <a
            [tooltip]="feedback"
            href="https://github.com/poweruptime/poweruptime/discussions/categories/feature-requests-ideas"
            target="_blank"
            rel="noopener"
            hlmSidebarMenuButton>
            <ng-icon name="lucideSend" />
            <span>{{ feedback }}</span>
          </a>
        </li>
      </ul>
    </hlm-sidebar-group>
  `,
  selector: 'nav-secondary',
  imports: [HlmSidebarImports, NgIcon, TranslocoPipe, RouterLink, IsSystemAdmin, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavSecondary {
  private readonly dialog = inject(HlmDialogService);

  protected openHelp() {
    this.dialog.open(HelpDialog, {showCloseButton: false});
  }
}
