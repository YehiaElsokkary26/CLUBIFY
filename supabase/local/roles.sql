-- Runs once, when the local database volume is first created.
-- Gives the service roles the same password as POSTGRES_PASSWORD so Auth and
-- the REST API can connect.
\set pgpass `echo "$POSTGRES_PASSWORD"`

ALTER USER authenticator       WITH PASSWORD :'pgpass';
ALTER USER supabase_auth_admin WITH PASSWORD :'pgpass';
ALTER USER supabase_admin      WITH PASSWORD :'pgpass';
ALTER USER postgres            WITH PASSWORD :'pgpass';
