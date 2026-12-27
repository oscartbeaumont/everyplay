-- Waitlist signups for services that are not available yet. The email is
-- stored lowercased so one address joins a service's waitlist once; someone
-- can join more than one service's list. can_test records the offer to help
-- test the integration before it launches.

create table waitlist_signups (
  id text primary key,                 -- ULID
  service text not null,               -- 'apple-music' | 'lastfm' | 'soundcloud'
  email text not null,
  can_test integer not null default 0,
  created_at integer not null,
  unique (service, email)
);

create index idx_waitlist_signups_service
  on waitlist_signups(service, created_at);
