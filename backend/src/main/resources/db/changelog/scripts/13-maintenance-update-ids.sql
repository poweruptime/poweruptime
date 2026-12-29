alter table maintenance_update add column public_id varchar(12);

update maintenance_update
set public_id = left(replace(gen_random_uuid()::text, '-', ''), 12);

alter table maintenance_update
    alter column public_id set not null,
    add constraint maintenance_update_public_id_unique unique (public_id);
