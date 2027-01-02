create table notification_method_data_webhook
(
    id              bigint                  not null
        constraint notification_method_data_webhook_id_unique
            unique
        constraint fk_notification_method_data_webhook_id__id
            references notification_method
            on update restrict on delete restrict,
    created_at      timestamp default now() not null,
    updated_at      timestamp default now() not null,
    webhook_url     varchar(2048)           not null,
    webhook_secret  varchar(512),
    webhook_headers text[]
);
