-- TELEGRAM is longer than the 7 characters that were enough until now
alter table notification_method
    alter column type type varchar(31);

create table notification_method_data_telegram
(
    id                 bigint                  not null
        constraint notification_method_data_telegram_id_unique
            unique
        constraint fk_notification_method_data_telegram_id__id
            references notification_method
            on update restrict on delete restrict,
    created_at         timestamp default now() not null,
    updated_at         timestamp default now() not null,
    telegram_bot_token varchar(128)            not null,
    telegram_chat_id   varchar(64)             not null
);

create table notification_method_data_teams
(
    id                 bigint                  not null
        constraint notification_method_data_teams_id_unique
            unique
        constraint fk_notification_method_data_teams_id__id
            references notification_method
            on update restrict on delete restrict,
    created_at         timestamp default now() not null,
    updated_at         timestamp default now() not null,
    teams_url          varchar(2048)           not null
);

create table notification_method_data_ntfy
(
    id                 bigint                  not null
        constraint notification_method_data_ntfy_id_unique
            unique
        constraint fk_notification_method_data_ntfy_id__id
            references notification_method
            on update restrict on delete restrict,
    created_at         timestamp default now() not null,
    updated_at         timestamp default now() not null,
    ntfy_server_url    varchar(2048)           not null,
    ntfy_topic         varchar(64)             not null,
    ntfy_access_token  varchar(128)
);
