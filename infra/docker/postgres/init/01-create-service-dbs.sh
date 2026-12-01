#!/bin/sh
set -eu

# Provision isolated databases and least-privilege service roles.
# Each microservice owns its own database and cannot access other services' tables.
create_service_db() {
  role_name="$1"
  db_name="$2"
  role_password="$3"

  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v role_name="$role_name" \
    -v db_name="$db_name" \
    -v role_password="$role_password" <<'EOSQL'
SELECT format('CREATE ROLE %I WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE', :'role_name', :'role_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'role_name')\gexec

SELECT format('CREATE DATABASE %I OWNER %I', :'db_name', :'role_name')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = :'db_name')\gexec

SELECT format('REVOKE ALL ON DATABASE %I FROM PUBLIC', :'db_name')\gexec
SELECT format('GRANT ALL PRIVILEGES ON DATABASE %I TO %I', :'db_name', :'role_name')\gexec
EOSQL
}

create_service_db "passport_svc" "passport_db" "${PASSPORT_DB_PASSWORD:-dev_passport_pass}"
create_service_db "foundry_svc"  "foundry_db"  "${FOUNDRY_DB_PASSWORD:-dev_foundry_pass}"
create_service_db "studio_svc"   "studio_db"   "${STUDIO_DB_PASSWORD:-dev_studio_pass}"
create_service_db "arcade_svc"   "arcade_db"   "${ARCADE_DB_PASSWORD:-dev_arcade_pass}"
create_service_db "signal_svc"   "signal_db"   "${SIGNAL_DB_PASSWORD:-dev_signal_pass}"
