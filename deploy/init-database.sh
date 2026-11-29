#!/usr/bin/env bash
set -euo pipefail
export APP_PASSWORD
APP_PASSWORD=$(cat /run/secrets/db_password)
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv app_password APP_PASSWORD
CREATE ROLE secureflow_app LOGIN PASSWORD :'app_password';
ALTER DATABASE secureflow OWNER TO secureflow_app;
REVOKE CONNECT ON DATABASE secureflow FROM PUBLIC;
SQL
