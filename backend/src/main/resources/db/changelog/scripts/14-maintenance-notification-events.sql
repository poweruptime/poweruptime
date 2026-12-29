alter table maintenance add column notification_events varchar[] not null default '{}';

update maintenance
set notification_events = array_remove(array[
    case when notify_scheduled then 'SCHEDULED' end,
    case when notify_started then 'STARTED' end,
    case when notify_ended then 'ENDED' end
], null);

alter table maintenance
    drop column notify_scheduled,
    drop column notify_started,
    drop column notify_ended;
