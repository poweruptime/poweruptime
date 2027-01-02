import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {MonitorDataType} from '@app/api';

import {MonitorEditFormDnsData} from './monitor-edit-form-dns-data';
import {MonitorEditFormHttpData} from './monitor-edit-form-http-data';
import {MonitorEditFormPushData} from './monitor-edit-form-push-data';
import {MonitorEditFormSSLCertificateData} from './monitor-edit-form-ssl-certificate-data';
import {MonitorEditFormTcpData} from './monitor-edit-form-tcp-data';

/** What a monitor of this type looks at */
@Component({
  template: `
    @switch (type()) {
      @case ('HTTP') {
        <pu-monitor-edit-form-http-data />
      }
      @case ('TCP') {
        <pu-monitor-edit-form-tcp-data />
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
    MonitorEditFormTcpData,
    MonitorEditFormPushData,
    MonitorEditFormSSLCertificateData,
  ],
})
export class MonitorEditFormData {
  readonly type = input.required<MonitorDataType>();
}
