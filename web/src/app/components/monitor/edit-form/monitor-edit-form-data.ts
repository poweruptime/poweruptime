import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {MonitorDataType} from '@app/api';

import {MonitorEditFormDnsData} from './monitor-edit-form-dns-data';
import {MonitorEditFormHttpData} from './monitor-edit-form-http-data';
import {MonitorEditFormPingData} from './monitor-edit-form-ping-data';
import {MonitorEditFormPushData} from './monitor-edit-form-push-data';
import {MonitorEditFormSSLCertificateData} from './monitor-edit-form-ssl-certificate-data';

/** What a monitor of this type looks at */
@Component({
  template: `
    @switch (type()) {
      @case ('HTTP') {
        <pu-monitor-edit-form-http-data />
      }
      @case ('PING') {
        <pu-monitor-edit-form-ping-data />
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
    }
  `,
  selector: 'pu-monitor-edit-form-data',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MonitorEditFormDnsData,
    MonitorEditFormHttpData,
    MonitorEditFormPingData,
    MonitorEditFormPushData,
    MonitorEditFormSSLCertificateData,
  ],
})
export class MonitorEditFormData {
  readonly type = input.required<MonitorDataType>();
}
