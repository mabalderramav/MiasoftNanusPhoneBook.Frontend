# MiasoftNanus PhoneBook Frontend

The web client of **MiasoftNanus PhoneBook**, a corporate phone book (directory). It is a responsive
**Angular 22** single-page application styled with **Angular Material 3** that consumes the
[MiasoftNanus PhoneBook Backend](https://github.com/mabalderramav/MiasoftNanusPhoneBook.Backend) REST API.

It lets administrators browse the directory of people (agenda) and manage the catalogs behind it: where
people sit (locations, work areas, workstations) and the users and profiles that administer the directory.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Architecture](#architecture)
- [Pages and routes](#pages-and-routes)
- [Backend contract](#backend-contract)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Testing](#testing)
- [Theming and responsive design](#theming-and-responsive-design)
- [Development workflow](#development-workflow)
- [License](#license)

---

## Features

- **Agenda (directory)**: contacts with phone lines (direct line, internal, corporate, direct access),
  workstation, location and status. Card view or table view (the choice is remembered), filter chips, a
  phone-friendly list with `tel:` / `mailto:` links, and photos or initials as avatars. The backend
  searches, filters, sorts (from the table headers) and paginates every layout, with a selectable page
  size (5, 10, 25, 50 or 100; 5 by default).
- **Contact photos**: choose, preview, replace or remove a contact's photo in the Agenda form dialog
  (JPG, PNG or WebP, up to 2 MB). The photo is uploaded after the contact is saved.
- **Catalogs**: Locations, Profiles, Users, Work areas and Workstations.
- **Full CRUD on every page**: searchable, sortable and paginated tables; create and edit dialogs with
  validation; delete with confirmation; snackbar feedback.
- **Relations as selects** populated from the backend (Workstation → Work area, User → Profile,
  Agenda → Workstation / Location / User).
- **Responsive shell**: top app bar and a side navigation that is docked on desktop and slides over the
  content on phones, with record counts per menu entry.
- **Clear loading, empty and error states**, with backend `ProblemDetails` messages shown to the user.

## Tech stack

| Concern         | Technology                                                                 |
|-----------------|----------------------------------------------------------------------------|
| Framework       | Angular 22 (standalone components, signals), TypeScript 6                  |
| UI components   | Angular Material 3 + Angular CDK 22, Material Symbols Outlined icons       |
| Forms           | Signal Forms (`@angular/forms/signals`)                                    |
| Data            | `HttpClient`, `httpResource`, RxJS 7                                       |
| Styling         | Material system tokens, Tailwind CSS 4 (PostCSS) for layout utilities      |
| Unit tests      | Vitest through `@angular/build:unit-test` (jsdom)                          |
| Formatting      | Prettier (`.prettierrc`), EditorConfig                                     |
| Build           | Angular CLI 22, `@angular/build:application` (esbuild)                     |
| Package manager | npm                                                                        |

## Project structure

```
MiasoftNanusPhoneBook.Frontend/
├── .agents/
│   ├── features/                 # Implementation plans per ticket (MN-xxx.md)
│   ├── promts/                   # Ticket prompts (MN-xxx.md)
│   └── skills/angular-developer/ # Angular skill used by AI agents (+ references/)
├── AGENT.md                      # Guidance for AI coding agents
├── command.txt                   # Useful Angular CLI commands
├── angular.json                  # CLI workspace (build, serve, test targets, budgets)
├── public/                       # Static assets (favicon)
└── src/
    ├── index.html                # Loads Roboto, Roboto Mono and Material Symbols fonts
    ├── main.ts                   # Bootstraps App with appConfig
    ├── material-theme.scss       # mat.theme() with the teal palette
    ├── _theme-colors.scss        # Generated teal palette
    ├── styles.css                # Tailwind import + shared global classes
    ├── environments/             # Backend base URL per build configuration
    └── app/
        ├── app.config.ts         # Router, HttpClient, icon font set
        ├── app.routes.ts         # Lazy routes, one per menu option
        ├── model/                # Entity interfaces and request types
        ├── services/             # HTTP services (GenericService + one per entity)
        ├── store/                # Signal stores (CrudStore / PagedCrudStore + one per entity)
        ├── shared/               # Reusable UI and helpers
        └── pages/                # Layout shell + one folder per entity
```

### `src/app/shared`

| File / folder                 | Purpose                                                                    |
|-------------------------------|----------------------------------------------------------------------------|
| `commons/crud-page.ts`        | Base class for list pages: search, create / edit / delete, snackbars       |
| `commons/text.ts`             | Small text helpers                                                         |
| `services/dialogs.service.ts` | Opens form dialogs (full screen on phones) and confirmations               |
| `services/notify.service.ts`  | `MatSnackBar` wrapper for success and error messages                       |
| `services/viewport.service.ts`| Phone breakpoint (`< 760 px`) as a signal                                  |
| `errors/http-error.ts`        | Turns `HttpErrorResponse` / `ProblemDetails` into a readable message       |
| `form-dialog/`                | `EntityFormDialog` base class and the dialog shell (title, actions, saving) |
| `data-table/`                 | Generic `MatTable` with sort, paginator, filter, actions column and states; with `serverPaged` the caller pages, filters and sorts (`sortChange`) |
| `page-header/`                | Crumb, title, description and "New …" button (FAB on phones)               |
| `search-field/`               | Search input bound to the page query                                       |
| `confirm-dialog/`             | "Delete X?" confirmation                                                   |
| `avatar/`                     | Photo or initials avatar                                                   |

## Architecture

Every entity is built from the same layers, with **Location** as the reference implementation:

```
Page component (CrudPage)          list, search, actions
  └─► Form dialog (EntityFormDialog)   Signal Forms model + validation
        └─► Store (CrudStore)          httpResource list + create / update / remove → reload
              └─► Service (GenericService)  HttpClient calls to /api/v1/<resource>
                    └─► Backend REST API
```

- **Model**: TypeScript interfaces that mirror the backend DTOs. Ids are UUID strings. When the write
  model differs from the read model (Agenda, User) there are separate request types and mappers.
- **Service**: `GenericService<T, TCreate, TUpdate>` provides `findAll`, `findById`, `save`, `update` and
  `delete`. Each entity service only sets its URL and adds endpoint-specific calls.
- **Store**: `CrudStore` loads the list with `httpResource` and exposes `$items`, `$loading`, `$error`,
  `$count`, `byId()`, `reload()` and Promise-based mutations. A `404` on a list is treated as an empty list.
  `PagedCrudStore` does the same for endpoints that return one page at a time (Agenda): it adds `$page`,
  `$pageSize`, `goTo()`, `$sort`, `sort()` and `filters()`. `$total` counts the matches and `$count` the
  whole collection. Both extend `EntityStore`.
  Stores are root singletons shared by pages, form selects and the navigation counts.
- **Page**: extends `CrudPage` and declares its table columns, form dialog and entity name.
- **Form dialog**: extends `EntityFormDialog`, defines a Signal Forms `form(model, schema)` and a
  `persist()` method. Backend validation errors are shown in a snackbar.

## Pages and routes

All routes are lazy loaded. The default route redirects to `/agenda`.

| Menu group | Page         | Route           | Main fields                                                                 |
|------------|--------------|-----------------|-----------------------------------------------------------------------------|
| Directory  | Agenda       | `/agenda`       | code, full name, email, enabled, phone lines, workstation, location, creator |
| Catalogs   | Locations    | `/locations`    | code, description                                                           |
| Catalogs   | Profiles     | `/profiles`     | profile name, description                                                   |
| Catalogs   | Users        | `/users`        | first / last name, user name (generated), birthdate, email, address, state, profile |
| Catalogs   | Work areas   | `/work-areas`   | code, name, description                                                     |
| Catalogs   | Workstations | `/workstations` | code, name, description, work area                                          |

## Backend contract

The frontend calls `${environment.HOST}/api/v1/<resource>`. Every resource exposes `GET` (list),
`GET /{id}`, `POST`, `PUT /{id}` and `DELETE /{id}`. Errors are RFC 9457 `ProblemDetails`.

| Resource     | Base path              | Extra endpoints used or available                                   |
|--------------|------------------------|---------------------------------------------------------------------|
| Agenda       | `/api/v1/agendas`      | `GET ?page=&pageSize=&search=&enabled=&locationId=&sortBy=&descending=` (paged list); `GET/PUT/DELETE /{id}/photo` (avatar, upload, remove); `PATCH /{id}` |
| Location     | `/api/v1/locations`    | —                                                                   |
| Profile      | `/api/v1/profiles`     | —                                                                   |
| User         | `/api/v1/users`        | `PUT /{id}/password` (`UserService.changePassword()`), `PATCH /{id}` |
| Work area    | `/api/v1/work-areas`   | —                                                                   |
| Workstation  | `/api/v1/workstations` | —                                                                   |

The backend's OpenAPI document at `http://localhost:5300/openapi/v1.json` is the source of truth for
field names and types (also browsable at `/scalar`).

Agenda list:

- `GET /agendas?page=1&pageSize=5` returns `{ data, page, pageSize, totalRecords, totalPages }`. `page` starts
  at 1 and `pageSize` is at most 100 (10 if missing). An empty list is a `200`, not a `404`.
- `search`, `enabled` and `locationId` are combined with AND, and the totals count only the matches. Leave out
  the ones that are not used: an empty `enabled=` or `locationId=` is an error.
- `sortBy` accepts the column keys of the Agenda table (`fullName` by default); another value answers `400`.
  `descending=true` reverses the order.
- The search is sent 300 ms after the last letter. While filtering, one more request with `pageSize=1` gets
  the total number of contacts for the side navigation.

Agenda photos:

- `PUT /{id}/photo` takes `multipart/form-data` with one field, `photo`. The backend checks the file
  name extension (`.jpg`, `.jpeg`, `.png`, `.webp`) and the size (2 MB); the frontend checks the same
  before sending.
- Every upload stores a new file and changes `imagePath`, so the avatar URL carries `?v=<imagePath>`
  to skip the browser cache.
- `PUT /{id}` also writes `imagePath`. The form dialog therefore sends the contact's current
  `imagePath` unchanged and applies the photo change **after** saving the contact.
- `DELETE /{id}/photo` (and `DELETE /{id}`) need the admin `X-Api-Key` header; see
  [Configuration](#configuration).

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) (current release) and npm
- Angular CLI (optional, otherwise use `npx ng`): `npm install -g @angular/cli`
- The [backend](https://github.com/mabalderramav/MiasoftNanusPhoneBook.Backend) running with the `Development` profile on
  `http://localhost:5300`. Its CORS policy allows `http://localhost:4200`.

### Install and run

```bash
npm install
npm start          # or: ng serve -o
```

Open `http://localhost:4200/`. The app reloads whenever a source file changes.

## Configuration

The backend base URL and the admin API key are set in `src/environments/`:

| File                         | Used by                          | `HOST`                  | `ADMIN_API_KEY`         |
|------------------------------|----------------------------------|-------------------------|-------------------------|
| `environment.development.ts` | `ng serve`, development builds   | `http://localhost:5300` | `your-admin-token-dev`  |
| `environment.ts`             | `ng build` (production, default) | `http://localhost:5305` | empty (set it)          |

`angular.json` swaps the files through `fileReplacements` in the `development` configuration. Update
`environment.ts` to the real backend URL and admin key before deploying a production build.

`ADMIN_API_KEY` is sent as `X-Api-Key` on admin-only calls (today: deleting a contact's photo). It must
match the backend's `TokenAdmin`. **Known limitation:** the key is compiled into the JavaScript bundle, so
anyone who can open the app can read it. This is acceptable for an internal tool only; real
authentication is a backend change.

## Scripts

| Command          | Description                                                        |
|------------------|--------------------------------------------------------------------|
| `npm start`      | `ng serve` — development server on `http://localhost:4200`         |
| `npm run build`  | `ng build` — production build into `dist/`                         |
| `npm run watch`  | `ng build --watch --configuration development`                     |
| `npm test`       | `ng test` — unit tests with Vitest                                  |

Scaffolding examples (more in `command.txt`):

```bash
ng g c pages/<name> --skip-tests     # component
ng g s services/<name> --skip-tests  # service
```

Production budgets (`angular.json`): initial bundle 500 kB warning / 1 MB error, component styles 4 kB
warning / 8 kB error.

## Testing

```bash
ng test
```

Unit tests run with Vitest in jsdom. They cover the generic HTTP service (URLs and methods), the CRUD store
(404 → empty list, reload after mutations), the paged store (page, size, filter and order changes,
totals, errors, page past the end), the Agenda search, quick filters, sorting and page size in cards and
table, the data table, the Agenda read → write mapper and photo validation, the Agenda photo endpoints and store operations, the photo field (validation, preview, remove / undo), form
dialogs (validation and submit payload for Location, User and Agenda, including the contact → photo
save order), the Location page and the app shell.

There is no end-to-end test setup yet.

## Theming and responsive design

- **Theme**: Material 3 with a custom **teal** palette (primary `#00796b`) generated with
  `ng generate @angular/material:theme-color` into `src/_theme-colors.scss`, Roboto typography, density 0,
  light color scheme. Component styles use Material system tokens such as `var(--mat-sys-primary)`.
- **Breakpoints**: phone `< 760 px`, tablet `760–1279 px`, desktop `≥ 1280 px`.
  - Side navigation: `side` mode and open on desktop, `over` mode and closed on phones (closes after
    navigating).
  - Tables scroll horizontally inside their container; on phones the Agenda shows a compact list.
  - Form dialogs are full screen on phones and use a two-column grid on larger screens.
- **Accessibility**: real buttons and links, `aria-label` on icon buttons, visible focus and touch targets of
  at least 44 px.

## Development workflow

- Work is tracked by tickets **`MN-xxx`**. The branch is named after the ticket (for example `MN-15`).
- Each ticket has a prompt in `.agents/promts/MN-xxx.md` and an implementation plan in
  `.agents/features/MN-xxx.md`.
- Commit and PR titles start with the ticket, for example
  `MN-15 — Phonebook: responsive Angular Material web app`.
- Adding a new entity: model → service → store → page + form dialog → route and navigation entry → tests.
  See [AGENT.md](AGENT.md) for the detailed checklist and coding conventions.
- Run `ng build` and `ng test` before opening a pull request.

## License

[MIT](LICENSE) © 2026 Miguel Aldo Balderrama Vaca
