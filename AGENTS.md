# Repository Guidelines

## Project Structure

ShopLedger is a small CommonJS Node/Express application. `server.js` wires the app and serves `public/` (HTML, browser JavaScript, and CSS). API routers live in `routes/`; business logic is in `lib/` (pricing, tax, inventory, orders, Khata ledger, reports, and invoice rendering). `config.js` contains shop settings and business rules. `data/db.json` is the file-backed data store. There is currently no test directory or documented build pipeline.

## Development Commands

- `npm start` runs `node server.js` and starts the local Express server (default port 3000; `PORT` can override it).
- `npm test` currently exits with “Error: no test specified”; it is not a working test suite.
- No build, lint, or formatting scripts are defined in `package.json`.

Before changing checkout or invoice behavior, trace both `lib/pricing.js` and `lib/invoice.js`; their calculations are separate. Treat `data/db.json` as application data, not a scratch fixture.

## Coding Style

Follow the existing JavaScript style: CommonJS `require`/`module.exports`, two-space indentation, semicolons, single-quoted strings, and `var` declarations. Use `camelCase` for functions and variables, lowercase filenames such as `orders.js`, and keep route handlers thin by placing reusable business logic in `lib/`. Avoid adding dependencies unless the change needs them.

## Testing Guidelines

No test framework, test files, or coverage requirement are present. For a behavior change, add focused tests if introducing a test framework is in scope; otherwise describe the manual verification performed. Do not treat `npm test` as successful validation until its placeholder script is replaced.

## Commits and Pull Requests

Git history was not readable in this workspace, so no existing commit convention could be confirmed. Use short imperative commit subjects (for example, `Fix invoice GST calculation`). Pull requests should explain the user-visible change, list the affected routes or modules, note any data format changes, and include screenshots for UI changes. Link related issues when available.

## Security and Data

Do not commit real customer data, credentials, or secrets. Configuration currently includes an admin key and business settings; move secrets to environment configuration before adding or changing credential handling. Changes to storage should account for `lib/store.js` reading and rewriting the whole JSON file.
