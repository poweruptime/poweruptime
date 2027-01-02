alter table monitor_data_http
    add column http_domain_expiry boolean default false not null,
    add column http_domain_valid_days_left bigint;
