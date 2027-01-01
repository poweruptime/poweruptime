-- Replaces the first live checks with a history that ends now: one check per minute for three days and one uptime per
-- day for a year. `outages` are minutes ago. Everything is computed from the monitor's name, so each run looks alike.
begin;

-- A check that is saved meanwhile would refer to rows that are deleted below
lock table check_result, check_result_log_entry, notification, sub_notification in share row exclusive mode;

create temp table outages (name text, starts int, length int);
insert into outages values
    ('Checkout API', 190, 14),
    ('Checkout API', 1510, 6),
    ('Marketing website', 2700, 9),
    ('Legacy billing', 47, 48),
    ('Legacy billing', 900, 35),
    ('Legacy billing', 2100, 60),
    ('Documentation', 610, 4),
    ('Redis cache', 1220, 11);

delete from sub_notification;
delete from notification;
delete from check_result_log_entry;
delete from check_result where maintenance_id is null;

create temp table history as
select m.id                                                        as monitor_id,
       (now() at time zone 'utc') - minute * interval '1 minute'    as at,
       case
           when exists (select from outages o
                        where o.name = m.name and minute <= o.starts and minute > o.starts - o.length) then 'D'
           else 'U' end                                            as status,
       -- A daily curve plus noise and a few spikes
       (30 + length(m.name) * 4
           + 18 * sin(minute / 229.0)
           + 12 * abs(sin(minute * 12.9898 + length(m.name)))
           + case when minute % 173 = 0 then 160 else 0 end)::bigint as ping
from monitor m
         cross join generate_series(1, 4320) minute
where m.deleted is null and m.status <> 'R' and m.type <> 'PUSH';

insert into check_result (public_id, created_at, updated_at, monitor_id, status, times_retried, previous_status,
                          picked_up_at, checked_at, ping, title, message)
select substr(md5(monitor_id || '-' || at || random()), 1, 21), at, at, monitor_id, status, 0,
       lag(status) over (partition by monitor_id order by at), at, at + interval '1 second',
       case when status = 'U' then ping end,
       case when status = 'U' then '200 - OK' else '503 - Service Unavailable' end,
       case when status = 'U' then '200 - OK' else 'Status code 503 is not in the allowed ranges 200 - 299' end
from history
order by at;

insert into notification (public_id, created_at, updated_at, check_result_id, title, public_check_result_id, monitor_id,
                          status)
select substr(md5('n' || c.id || random()), 1, 21), c.created_at, c.created_at, c.id,
       c.title,
       c.public_id, c.monitor_id, c.status
from check_result c
         join monitor m on m.id = c.monitor_id
where c.previous_status <> c.status and c.maintenance_id is null
order by c.created_at;

insert into sub_notification (public_id, created_at, updated_at, notification_id, notification_method_id, title, message,
                              queued_at, picked_up_at, sent_at, error)
select substr(md5('s' || n.id || mm.notification_method_id || random()), 1, 21), n.created_at, n.created_at, n.id,
       mm.notification_method_id, n.title, n.title, n.created_at, n.created_at,
       case when nm.type = 'EMAIL' then null else n.created_at + interval '2 seconds' end,
       case when nm.type = 'EMAIL' then 'Could not connect to SMTP host: mail.acme.test, port: 587' end
from notification n
         join monitor_notification_method mm on mm.monitor_id = n.monitor_id
         join notification_method nm on nm.id = mm.notification_method_id;

delete from historical_day_uptime;
insert into historical_day_uptime (monitor_id, date, uptime)
select m.id, current_date - day,
       case
           when (day * 7 + length(m.name)) % 61 = 0 then 91.4
           when (day * 5 + length(m.name)) % 37 = 0 then 98.2
           when (day * 3 + length(m.name)) % 23 = 0 then 99.6
           else 100 end
from monitor m
         cross join generate_series(1, 365) day
where m.deleted is null;

commit;
