alter table maintenance
    alter column ends_at drop not null,
    add column public_description text;

create table maintenance_update
(
    id bigserial primary key,
    maintenance_id bigint not null references maintenance on delete cascade,
    published_at timestamp not null,
    body text not null
);

create index maintenance_update_window on maintenance_update (maintenance_id, published_at desc);
