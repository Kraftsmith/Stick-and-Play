-- Stick & Play: the tables of the app (Specs/features/cloud-sync.md 5.2).
-- Apply after the sign-in tables of Better Auth ("user", session, account, verification, "rateLimit"), which are in
-- server/auth.sql: the tables below point at "user". How to apply: server/README.md. Safe to run again.

create table if not exists profiles (
  id          uuid primary key,                          -- profile_id, made by the device
  account_id  text not null references "user"(id) on delete cascade,
  version     integer not null default 0,
  schema      integer not null default 1,
  state       jsonb   not null check (pg_column_size(state) <= 262144),   -- the document (4.2), 256 KB at most
  device_id   text,                                      -- a random UUID of the device, not a serial number
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
create index if not exists profiles_account_id_idx on profiles (account_id);

-- the child's card (Specs/features/account.md 4.2, 4.8): beside the document, so that an older version of the app, which
-- writes the whole document, cannot erase it. null = never set (an older app, or no consent); '' = cleared by the parent
alter table profiles add column if not exists name   text check (char_length(name) <= 24);
alter table profiles add column if not exists avatar text check (char_length(avatar) <= 40);

-- two living profiles per account at most (four until 2026-11-29: a family that has more keeps them); the API and the
-- app stop earlier, this is the last line of defence. A row that is already there is let through: the trigger also
-- fires for an `insert ... on conflict do update` that only updates it (account.md 4.7).
create or replace function profiles_limit() returns trigger language plpgsql as $$
begin
  if exists (select 1 from profiles where id = new.id) then return new; end if;
  if (select count(*) from profiles where account_id = new.account_id and deleted_at is null) >= 2 then
    raise exception 'too many profiles';
  end if;
  return new;
end $$;
drop trigger if exists profiles_limit on profiles;
create trigger profiles_limit before insert on profiles for each row execute function profiles_limit();

create table if not exists promo_codes (
  code        text primary key,                          -- 'FRIENDS2026A1B2': upper case, no spaces or dashes
  kind        text not null,                             -- friends | partner | promo
  days        integer,                                   -- how long the right lasts; null = for ever
  max_uses    integer not null default 1,
  used        integer not null default 0,
  expires_at  timestamptz,
  note        text
);
create table if not exists promo_redemptions (
  code        text references promo_codes(code),
  account_id  text references "user"(id) on delete cascade,
  redeemed_at timestamptz default now(),
  primary key (code, account_id)                         -- one code, once per account
);

-- Premium given by this server: a promo code turned into a right until a date (Specs/features/subscription.md 6).
-- A subscription bought in a store is not here: the app learns about it from the store's SDK.
create table if not exists premium_grants (
  account_id  text primary key references "user"(id) on delete cascade,
  until       timestamptz,                               -- null = for ever (a code of the kind 'friends')
  source      text not null default 'promo',
  code        text,                                      -- the code that gave or extended it last
  granted_at  timestamptz not null default now()
);

-- The marks of /admin/, "Реплики" (Specs/features/admin.md 3.6, 5): a line that sounds wrong, with what is wrong, to be
-- recorded anew. Not tied to an account: the admin's e-mail is kept as text, a mark outlives a changed admin.
create table if not exists voice_marks (
  key        text primary key,                       -- "lang|text", the key of the clip (app/voice.js)
  clip       text,                                   -- the clip's file when it was marked; null = a line without a clip
  note       text not null default '' check (char_length(note) <= 1000),
  marked_by  text not null,
  marked_at  timestamptz not null default now()
);
