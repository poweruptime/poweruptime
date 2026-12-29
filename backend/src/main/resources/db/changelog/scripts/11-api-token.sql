create table api_token
(
    id           bigserial
        primary key,
    public_id    varchar(12)             not null
        constraint api_token_public_id_unique
            unique,
    created_at   timestamp default now() not null,
    updated_at   timestamp default now() not null,
    name         varchar(70) collate "numeric" not null,
    user_id      bigint                  not null
        constraint fk_api_token_user_id__id
            references "user"
            on update restrict on delete cascade,
    team_id      bigint                  not null
        constraint fk_api_token_team_id__id
            references team
            on update restrict on delete cascade,
    token_hash   varchar(64)             not null
        constraint api_token_token_hash_unique
            unique,
    scopes       varchar[]               not null,
    expires_at   timestamp,
    last_used_at timestamp
);

create index api_token_user_id
    on api_token (user_id);

create index api_token_team_id
    on api_token (team_id);
