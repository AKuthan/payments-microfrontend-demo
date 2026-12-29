# payments-microfrontend-demo

A payments back-office panel built as a micro-frontend: one host application ("shell") and two
remote applications that are loaded at run time with Webpack 5 Module Federation. Users can browse
invoices and pay them through a three-step form. All data is invented and served by a local mock
API. Nothing in this repository talks to a real payment system.

## Architecture

```mermaid
flowchart TB
    browser([Browser])

    subgraph shell["apps/shell (host, port 3000)"]
        direction TB
        layout["Layout, navigation, routing, fake login"]
        store[("Redux store<br/>auth slice + RTK Query cache")]
        boundary["React.lazy + Suspense + error boundary<br/>around each remote"]
    end

    subgraph invoices["apps/invoices (remote, port 3001)"]
        invoicesApp["InvoicesApp<br/>invoice list, invoice detail"]
    end

    subgraph payments["apps/payments (remote, port 3002)"]
        paymentsApp["PaymentsApp<br/>three-step pay flow"]
    end

    shared["packages/shared<br/>types, RTK Query API client, money and date formatting"]
    api["packages/mock-api (Express, port 4000)<br/>seeded invoices, latency, 1 in 10 payments fails"]

    browser --> shell
    boundary -- "remoteEntry.js at run time" --> invoicesApp
    boundary -- "remoteEntry.js at run time" --> paymentsApp
    invoicesApp -- "RTK Query hooks" --> shared
    paymentsApp -- "RTK Query hooks" --> shared
    store -- "api.reducer, api.middleware" --> shared
    shared -- "HTTP /api (proxied by the shell dev server)" --> api
```

```
apps/
  shell/       host: layout, routes, store, login, error boundary for remotes
  invoices/    remote: invoice list and invoice detail
  payments/    remote: pay-invoice flow
packages/
  shared/      TypeScript types, the RTK Query API client, formatMoney / formatDate
  mock-api/    Express server with in-memory data
webpack.common.js   loader settings and the list of shared singletons, used by all three apps
```

Routes:

| URL                    | Owner           | Screen                                                                        |
| ---------------------- | --------------- | ----------------------------------------------------------------------------- |
| `/login`               | shell           | Fake login. Any user name and password are accepted.                          |
| `/invoices`            | invoices remote | Invoice list: paging, sorting, status filter, search. All done by the server. |
| `/invoices/:invoiceId` | invoices remote | Invoice detail with lines and payment history.                                |
| `/payments`            | payments remote | Select invoices, choose a payment method, review and confirm, result.         |

The two remotes do not import each other. The only thing they share is a URL: the invoice detail
page links to `/payments?invoiceId=<id>`, and the payment result links back to `/invoices`.

## How to run it

You need Node.js 22 or newer and pnpm 12 (`npm install -g pnpm`).

```bash
pnpm install
pnpm dev
```

`pnpm dev` starts four processes: the shell (3000), the invoices remote (3001), the payments remote
(3002) and the mock API (4000). Open <http://localhost:3000> and log in with any user name and
password.

Other commands, all run from the repository root:

| Command          | What it does                                                              |
| ---------------- | ------------------------------------------------------------------------- |
| `pnpm test`      | Runs all Jest tests.                                                      |
| `pnpm lint`      | Runs ESLint.                                                              |
| `pnpm typecheck` | Runs `tsc --noEmit` in every package.                                     |
| `pnpm build`     | Builds the shell and both remotes for production into each app's `dist/`. |
| `pnpm format`    | Formats the code with Prettier.                                           |

Things to try:

- Pay a few invoices. About one payment in ten is declined by the mock API and shows the failure
  screen. "Try again" returns to the review step with the form still filled in.
- After a successful payment, go back to the invoice list. The paid invoice shows as "Paid" without
  any code asking for a refresh (see "Shared dependencies and the shared store").
- Start everything without the invoices remote
  (`pnpm --parallel --filter @demo/shell --filter @demo/payments --filter @demo/mock-api run dev`) and
  open `/invoices`. The remote cannot be downloaded, so the error boundary shows "Invoices is
  unavailable" while the header, the menu and the logout button keep working.

The mock data is created when the API starts and is kept in memory. Restart `pnpm dev` to reset it.

## Why Module Federation, and the trade-offs

The goal of a micro-frontend is that separate teams can build and deploy parts of one application
on their own schedule. Module Federation does this at run time: the shell does not contain the
remotes' code. It downloads each remote's `remoteEntry.js` when the user first opens that remote's
route. A remote can be deployed again without rebuilding the shell.

I chose it over the alternatives for these reasons:

- **Against a single bundle (one SPA, or packages in a monorepo built together):** simpler, but
  every change to any part needs a new build and deployment of the whole application.
- **Against iframes:** strong isolation, but each frame loads its own copy of React and Ant Design,
  and routing, sizing and shared login become awkward.
- **Against single-spa:** it is built to combine different frameworks on one page. Here everything
  is React, so its lifecycle layer would add concepts without adding value.
- Module Federation is part of Webpack 5 itself. There is no extra runtime library to learn, and
  the remotes are ordinary React components for the shell: `lazy(() => import('invoices/InvoicesApp'))`.

What it costs:

- **No compile-time contract.** TypeScript cannot see a remote. `apps/shell/src/remotes.d.ts`
  declares by hand what each remote exposes. If a remote changes its export, the shell still
  compiles and fails at run time.
- **Failures move to run time.** A remote can be down or return an old file. Every remote has to
  be wrapped in an error boundary and a loading state, as the shell does in `RemoteModule.tsx`.
- **Shared dependency versions must be coordinated.** With `singleton: true` the first loaded copy
  of React wins. If a remote was built against an incompatible version, Webpack only prints a
  console warning and the remote may break. Independent deployment is therefore limited: all apps
  must stay on compatible versions of React, the router, Ant Design and Redux.
- **No isolation.** All apps share one DOM, one global CSS scope and one JavaScript context. A
  badly behaved remote can affect the others.
- **More moving parts locally.** Development needs one dev server per app, and the build is tied
  to Webpack (or a compatible bundler such as Rspack).

For a product owned by one small team, a single SPA is the better choice. Module Federation pays
off when there are several teams and independent release schedules.

## Shared dependencies and the shared store

### Shared dependencies

`webpack.common.js` holds one list that all three apps pass to `ModuleFederationPlugin`:
`react`, `react-dom`, `react-router`, `antd`, `@reduxjs/toolkit` and `react-redux`, each with
`singleton: true` and `requiredVersion` taken from the app's own `package.json`.

These packages must be singletons because they keep state in module scope. React's hooks, the
router's context and the react-redux context only work when the component and the provider use
the same copy of the library. With two copies of React, a remote would throw "Invalid hook call".
With two copies of react-redux, a remote would not find the store that the shell provides.

Each app still bundles its own copy of every shared package as a fallback. At run time the copies
are compared and only one is downloaded and used.

The entry file of the shell, `src/index.ts`, contains only `import('./bootstrap')`. This
asynchronous step is required: it gives Webpack time to negotiate the shared modules before any
application code asks for React.

The workspace package `@demo/shared` is also shared as a singleton. This matters for the store.

### The shared store

- The shell creates the only Redux store (`apps/shell/src/store/store.ts`) and renders the only
  `<Provider>` and the only `<BrowserRouter>`. The remotes render below them.
- The RTK Query API object is defined once, in `packages/shared/src/api.ts`. The shell adds its
  reducer and middleware to the store. The remotes never touch the store directly. They call the
  generated hooks (`useGetInvoicesQuery`, `useCreatePaymentMutation`, ...).
- Because `@demo/shared` is a singleton, all three apps use the same API object and therefore the
  same cache. This is what makes cross-remote invalidation work: `createPayment` in the payments
  remote invalidates the `Invoice` tags, and RTK Query refetches the invoice queries that the
  invoices remote is showing. No component calls `refetch` after a payment.
- State that belongs to one screen is not in Redux. The invoice list's paging and filters and the
  payment form's steps use `useReducer` with plain reducer functions inside the remote. Only state
  that several apps need (the login, the server cache) is in the shared store.

The cost of this design is coupling. The remotes cannot run without a host that provides the store
and the router, and a change to `packages/shared` affects every app.

## Design notes

- **Money** is an integer number of minor units everywhere (`totalMinor`, `paidMinor`). It is
  converted to text only in `formatMoney`, which uses integer arithmetic. TRY, EUR and USD are
  supported. All three have two minor digits.
- **Invoice status** (open, partially paid, paid, overdue) is calculated by the API from the
  amounts and the due date. It is not stored.
- **Validation** of the payment form is in pure functions (`apps/payments/src/wizard/validation.ts`)
  that take values and return messages. The components only display the result.
- **Container and presentational components.** `InvoiceListPage` and `PaymentWizard` own state and
  server calls. `InvoiceTable` and the step components receive props and report events. The
  component tests cover the second group without a store or a network.
- **Compilation** uses SWC in both Webpack and Jest. Type checking is a separate step (`tsc --noEmit`).

Versions were chosen for tool compatibility: TypeScript 6 (typescript-eslint does not support
TypeScript 7 yet) and React Router 7 (version 8 is published as ES modules only and uses
`import.meta`, which Jest's CommonJS mode cannot load).

## Tests

- Reducers: `authSlice`, `invoiceListReducer`, `paymentWizardReducer`.
- Formatting helpers and API helper functions in `packages/shared`.
- Payment form validation.
- Components: `InvoiceTable`, the three payment steps, the payment result, and the shell's error
  boundary for remotes.
- Mock API: status calculation, filtering, sorting and paging.

GitHub Actions (`.github/workflows/ci.yml`) runs lint, format check, type-check, tests and build
on every push.

## What I would do differently in a production system

- **Authentication.** Replace the fake login with a real identity provider (OpenID Connect), keep
  the session in an HTTP-only cookie, and check permissions on the server. Here the login is lost
  on page reload because it is only in memory.
- **Remote URLs at run time.** The remote addresses are fixed at build time (environment variables
  in `apps/shell/webpack.config.js`). In production the shell should read them from a manifest or
  configuration endpoint at start-up, so a remote can be released or rolled back without building
  the shell.
- **Caching and versioning.** `remoteEntry.js` must be served with `no-cache`, and all other files
  with content hashes and long cache lifetimes.
- **Typed contracts between shell and remotes.** Generate the remote type declarations in the
  remote's build and publish them, instead of writing `remotes.d.ts` by hand. Add a CI check that
  fails when a remote changes what it exposes.
- **One pipeline per app.** Here one workflow builds everything. Independent deployment needs a
  pipeline per remote that runs only when that remote (or a shared package) changes.
- **Version policy for shared packages.** Treat `packages/shared` as a published, versioned
  library with a change log, and agree on an upgrade process for the singleton dependencies.
- **Payments.** Send an idempotency key with every payment request so a retry cannot pay twice.
  Treat client-side validation as a convenience only. Handle "pending" results, because real
  payment providers often answer asynchronously.
- **Money.** Take the number of minor digits from currency data (JPY has none, KWD has three) and
  format with the user's locale.
- **More kinds of tests.** Integration tests for the container components with a mocked network
  (for example MSW), and end-to-end tests (for example Playwright) that run the shell and the
  remotes together. Those are the tests that catch a broken contract between apps.
- **Monitoring.** Report errors caught by the error boundaries and failed remote downloads to an
  error tracking service, with the remote's name and version.
- **List state in the URL.** Keep the page, sorting and filters in the query string so a filtered
  list can be bookmarked and survives a reload.
- **Standalone mode for remotes.** Give each remote a small development host with its own store,
  so a team can work on it without running the shell.
- **Security headers**, especially a Content Security Policy that lists the allowed remote origins.

## Notes for readers coming from AngularJS

| AngularJS                                                                  | React in this project                                                                                                                                                                               | Example                                                           |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **Service** (singleton with data access or shared logic, injected by name) | A plain module that is imported. Server access is the RTK Query API object and its hooks. Shared client state is a Redux slice. There is no dependency injection container: `import` does that job. | `packages/shared/src/api.ts`, `apps/shell/src/store/authSlice.ts` |
| **Controller** (holds `$scope` state and handlers for a view)              | A function component. State comes from hooks (`useState`, `useReducer`, RTK Query hooks) and handlers are functions inside the component. The JSX it returns is the template.                       | `apps/invoices/src/list/InvoiceListPage.tsx`                      |
| **Directive** (reusable element or behaviour)                              | An element directive is a component that takes props. A behaviour directive is usually a custom hook, or a wrapper component.                                                                       | `InvoiceTable.tsx`, `InvoiceStatusTag.tsx`, `RemoteModule.tsx`    |
| **Two-way binding** (`ng-model`)                                           | One-way data flow. An input gets its `value` from state and reports changes through `onChange`. The handler updates the state, and React renders again. This is called a controlled input.          | `ChoosePaymentMethodStep.tsx`                                     |

Two more differences are worth knowing. There is no digest cycle and no `$watch`: React renders a
component again when its state or props change, and values derived from state (such as the
validation messages in `PaymentWizard`) are simply calculated during rendering. AngularJS filters
(`{{ amount | currency }}`) are plain functions here: `formatMoney(amount, currency)`.
