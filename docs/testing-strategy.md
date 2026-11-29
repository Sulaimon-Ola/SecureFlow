# Automated testing strategy

Vitest covers application validation and React component behavior. Supertest exercises Express against real PostgreSQL with isolated schemas, including rollback, concurrent ordering and retries. The per-workspace gates remain 80% lines, statements and functions and 75% branches. Vitest includes API entry points and application source. Playwright covers user journeys and live API boundaries against the built Vite application and a dedicated PostgreSQL fixture database.

Use Node and npm as pinned in the repository, Docker or a local PostgreSQL 17 instance, and Chromium. For a disposable local database:

```sh
docker run -d --name secureflow-e2e-db -p 127.0.0.1:55434:5432 \
  -e POSTGRES_PASSWORD=ci-fixture -e POSTGRES_DB=secureflow_e2e postgres:17-alpine
docker exec secureflow-e2e-db pg_isready -U postgres -d secureflow_e2e
export E2E_DATABASE_URL=postgresql://postgres:ci-fixture@127.0.0.1:55434/secureflow_e2e
npm ci --no-audit --no-fund
npx --no-install playwright install chromium
npm run build
npm run test:e2e
docker rm -f secureflow-e2e-db
```

Wait for database readiness before running Playwright. Linux runners can install system libraries with `npx --no-install playwright install --with-deps chromium`. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` explicitly to use an installed Chromium for local diagnostics.

The suite accepts only a loopback URL for a database named `secureflow_e2e`. Use a disposable instance because the suite resets tables, applies the real migrations, and seeds fictional records before tests. A fixed public fixture token exists only in the loopback API started by Playwright. The suite never reads a real administrator token or deployment credentials. Tests use one worker for repeatable fixture state.

Tests cover catalogue, details, admin creation and editing, checkout, confirmation reload, stock changes, validation and authorization failures, and a 390 px viewport. The runner produces HTML and JUnit reports, and saves screenshots and traces on failure. Trace data may contain fictional request data and the public fixture token, so use the fixture instance only. The successful checkout attaches a screenshot with fictional order data.

Playwright provides isolated browser contexts, web-server orchestration, request assertions and traces. Cypress offers an interactive runner with a different execution model. Selenium offers a broad WebDriver ecosystem and would require additional harness code. Playwright fits the small Chromium-focused case study. [Playwright test configuration](https://playwright.dev/docs/test-configuration) · [Playwright trace viewer](https://playwright.dev/docs/trace-viewer) · [Cypress architecture](https://docs.cypress.io/app/get-started/why-cypress) · [Selenium WebDriver](https://www.selenium.dev/documentation/webdriver/)
