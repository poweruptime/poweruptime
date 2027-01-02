import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {MonitorDataType} from '@app/api';

import {MonitorEditFormDnsData} from './monitor-edit-form-dns-data';
import {MonitorEditFormDomainExpiryData} from './monitor-edit-form-domain-expiry-data';
import {MonitorEditFormHttpData} from './monitor-edit-form-http-data';
import {MonitorEditFormPushData} from './monitor-edit-form-push-data';
import {MonitorEditFormServerData} from './monitor-edit-form-server-data';
import {MonitorEditFormSSLCertificateData} from './monitor-edit-form-ssl-certificate-data';
import {MonitorEditFormWebSocketData} from './monitor-edit-form-websocket-data';

/** What a monitor of this type looks at */
@Component({
  template: `
    @switch (type()) {
      @case ('HTTP') {
        <pu-monitor-edit-form-http-data />
      }
      @case ('DNS') {
        <pu-monitor-edit-form-dns-data />
      }
      @case ('SSL_CERTIFICATE') {
        <pu-monitor-edit-form-ssl-certificate-data />
      }
      @case ('PUSH') {
        <pu-monitor-edit-form-push-data />
      }
      @case ('DOMAIN_EXPIRY') {
        <pu-monitor-edit-form-domain-expiry-data />
      }
      @case ('WEBSOCKET') {
        <pu-monitor-edit-form-websocket-data />
      }
      @default {
        <pu-monitor-edit-form-server-data [type]="type()" />
      }
    }
  `,
  selector: 'pu-monitor-edit-form-data',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MonitorEditFormDnsData,
    MonitorEditFormHttpData,
    MonitorEditFormDomainExpiryData,
    MonitorEditFormServerData,
    MonitorEditFormWebSocketData,
    MonitorEditFormPushData,
    MonitorEditFormSSLCertificateData,
  ],
})
export class MonitorEditFormData {
  readonly type = input.required<MonitorDataType>();
}
