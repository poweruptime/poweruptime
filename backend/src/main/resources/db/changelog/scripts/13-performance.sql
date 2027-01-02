-- Checks of a monitor, newest first. Also contains what is needed to count and filter them without reading the table.
create index check_result_monitor_id_created_at
    on check_result (monitor_id, created_at, id) include (status);

-- Only the few checks that changed the status. The condition has to match the one in CheckResultPageRepository.
create index check_result_changes
    on check_result (monitor_id, created_at, id) include (status)
    where status <> previous_status and maintenance_notice = false;

-- Everything needed to calculate uptime and ping
drop index check_result_monitor_id_picked_up_at;
create index check_result_monitor_id_picked_up_at
    on check_result (monitor_id, picked_up_at) include (status, previous_status, ping, maintenance_notice);

-- Replaced by the indexes above
drop index check_result_monitor_status;

-- Reading only an index works for vacuumed rows. By default, that waits until a fifth of the table has changed.
alter table check_result
    set (autovacuum_vacuum_scale_factor = 0.01, autovacuum_vacuum_insert_scale_factor = 0.01);

create index monitor_push_entry_push_id_created_at
    on monitor_push_entry (push_id, created_at);

create index sub_notification_created_at
    on sub_notification (created_at);
