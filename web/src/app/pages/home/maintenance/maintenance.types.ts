import type {paths} from '@app/api';

export type MaintenanceState = NonNullable<
  paths['/v1/maintenance']['get']['parameters']['query']['state']
>;
