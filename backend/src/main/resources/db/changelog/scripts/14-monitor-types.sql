-- "Ping" always was a connection to a port. The name is now free for real pings, which have their own type.
alter table monitor_data_ping rename to monitor_data_tcp;
alter table monitor_data_tcp rename constraint monitor_data_ping_id_unique to monitor_data_tcp_id_unique;
alter table monitor_data_tcp rename constraint fk_monitor_data_ping_id__id to fk_monitor_data_tcp_id__id;
alter table monitor_data_tcp rename column ping_ip to tcp_host;
alter table monitor_data_tcp rename column ping_port to tcp_port;
alter table monitor_data_tcp alter column tcp_host type varchar(253);

update monitor set type = 'TCP' where type = 'PING';
