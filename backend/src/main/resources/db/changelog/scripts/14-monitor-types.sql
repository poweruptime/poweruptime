-- "Ping" always was a connection to a port. The name is now free for real pings, which have their own type.
alter table monitor_data_ping rename to monitor_data_tcp;
alter table monitor_data_tcp rename constraint monitor_data_ping_id_unique to monitor_data_tcp_id_unique;
alter table monitor_data_tcp rename constraint fk_monitor_data_ping_id__id to fk_monitor_data_tcp_id__id;
alter table monitor_data_tcp rename column ping_ip to tcp_host;
alter table monitor_data_tcp rename column ping_port to tcp_port;
alter table monitor_data_tcp alter column tcp_host type varchar(253);

update monitor set type = 'TCP' where type = 'PING';

alter table monitor_data_http
    alter column http_auth_type type varchar(6),
    add column http_search_term_inverted boolean default false not null,
    add column http_headers jsonb default '[]' not null,
    add column http_json_assertions jsonb default '[]' not null,
    add column http_max_response_time_ms bigint,
    add column http_bearer_token varchar(4096);

alter table monitor_data_push
    add column push_grace_period_seconds bigint,
    add column push_cron varchar(100);
