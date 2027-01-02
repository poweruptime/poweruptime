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
    add column push_cron varchar(100),
    add column push_cron_since timestamp;

create table monitor_data_icmp
(
    id         bigint                  not null
        constraint monitor_data_icmp_id_unique
            unique
        constraint fk_monitor_data_icmp_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    icmp_host varchar(253) not null
);

create table monitor_data_domain_expiry
(
    id         bigint                  not null
        constraint monitor_data_domain_expiry_id_unique
            unique
        constraint fk_monitor_data_domain_expiry_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    domain_expiry_domain varchar(253) not null,
    domain_expiry_valid_days_left bigint
);

create table monitor_data_smtp
(
    id         bigint                  not null
        constraint monitor_data_smtp_id_unique
            unique
        constraint fk_monitor_data_smtp_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    smtp_host varchar(253) not null,
    smtp_port integer not null,
    smtp_security varchar(8) not null,
    smtp_ignore_tls boolean not null,
    smtp_certificate_valid_days_left bigint
);

create table monitor_data_websocket
(
    id         bigint                  not null
        constraint monitor_data_websocket_id_unique
            unique
        constraint fk_monitor_data_websocket_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    websocket_url varchar(2048) not null,
    websocket_headers jsonb not null,
    websocket_ignore_tls boolean not null
);

create table monitor_data_grpc
(
    id         bigint                  not null
        constraint monitor_data_grpc_id_unique
            unique
        constraint fk_monitor_data_grpc_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    grpc_host varchar(253) not null,
    grpc_port integer not null,
    grpc_service varchar(255),
    grpc_tls boolean not null,
    grpc_ignore_tls boolean not null
);

create table monitor_data_postgresql
(
    id         bigint                  not null
        constraint monitor_data_postgresql_id_unique
            unique
        constraint fk_monitor_data_postgresql_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    postgresql_host varchar(253) not null,
    postgresql_port integer not null,
    postgresql_database varchar(128),
    postgresql_username varchar(512) not null,
    postgresql_password varchar(512),
    postgresql_query varchar(4096),
    postgresql_tls boolean not null,
    postgresql_ignore_tls boolean not null
);

create table monitor_data_mysql
(
    id         bigint                  not null
        constraint monitor_data_mysql_id_unique
            unique
        constraint fk_monitor_data_mysql_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    mysql_host varchar(253) not null,
    mysql_port integer not null,
    mysql_database varchar(128),
    mysql_username varchar(512) not null,
    mysql_password varchar(512),
    mysql_query varchar(4096),
    mysql_tls boolean not null,
    mysql_ignore_tls boolean not null
);

create table monitor_data_redis
(
    id         bigint                  not null
        constraint monitor_data_redis_id_unique
            unique
        constraint fk_monitor_data_redis_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    redis_host varchar(253) not null,
    redis_port integer not null,
    redis_username varchar(512),
    redis_password varchar(512),
    redis_tls boolean not null,
    redis_ignore_tls boolean not null
);

create table monitor_data_rabbitmq
(
    id         bigint                  not null
        constraint monitor_data_rabbitmq_id_unique
            unique
        constraint fk_monitor_data_rabbitmq_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    rabbitmq_host varchar(253) not null,
    rabbitmq_port integer not null,
    rabbitmq_virtual_host varchar(255) not null,
    rabbitmq_username varchar(512) not null,
    rabbitmq_password varchar(512),
    rabbitmq_tls boolean not null,
    rabbitmq_ignore_tls boolean not null
);

create table monitor_data_mqtt
(
    id         bigint                  not null
        constraint monitor_data_mqtt_id_unique
            unique
        constraint fk_monitor_data_mqtt_id__id
            references monitor
            on update restrict on delete restrict,
    created_at timestamp default now() not null,
    updated_at timestamp default now() not null,
    mqtt_host varchar(253) not null,
    mqtt_port integer not null,
    mqtt_username varchar(512),
    mqtt_password varchar(512),
    mqtt_tls boolean not null,
    mqtt_ignore_tls boolean not null
);
