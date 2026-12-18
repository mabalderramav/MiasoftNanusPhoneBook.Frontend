# AGENT.md — MiasoftNanusPhoneBook.Frontend

Guidance for AI coding agents working in this repository. Read this first. `README.md` has the full human
documentation (features, structure, backend contract, configuration).

## What this is

Responsive web client for the MiasoftNanus corporate phone book. It consumes the REST API in the sibling
repository `../MiasoftNanusPhoneBook.Backend` and offers one CRUD page per entity: **Agenda** (directory
entries) and the catalogs **Locations, Profiles, Users, Work areas, Workstations**.

- **Angular 22** (standalone components, signals, zones by default), **TypeScript 6**
- **Angular Material 3** + CDK, teal theme (`#00796b`) generated into `src/_theme-colors.scss`
- **Signal Forms** (`@angular/forms/signals`) for every form. Do not add Reactive or template-driven forms.
- **`httpResource`** for list loading, `HttpClient` + `firstValueFrom` for mutations
- **Tailwind CSS 4** (PostCSS) for layout utilities only; colors come from Material system tokens
- **Vitest** (via `@angular/build:unit-test`, jsdom) for unit tests; **Prettier** for formatting
- Project skill: **`.agents/skills/angular-developer/SKILL.md`**. Load it (and the matching file in
  `references/`) before writing Angular code.

## Commands

Run these from the repository root. `ng` is also available as `npx ng`.

```bash
npm install
npm start            # ng serve → http://localhost:4200 (development config, backend on :5300)
npm run build        # ng build (production config, output in dist/)
npm run watch        # ng build --watch --configuration development
npm test             # ng test (Vitest)

# Scaffolding (see command.txt)
ng g c pages/<name> --skip-tests
ng g s services/<name> --skip-tests
```

- **Always run `ng build` after generating or changing code** (the skill requires it) and fix every error.
  The only accepted warning is the initial bundle budget (~580 kB vs the 500 kB warning limit).
- Run `ng test` before you finish. All specs must pass.
- The app needs the backend running (`dotnet run --project src/MiasoftNanus.PhoneBook.WebApi --launch-profile
  Development` in the backend repo) for manual checks. The backend's CORS policy allows `http://localhost:4200`.

## Layout

```
src/
├── _theme-colors.scss          # Generated teal palette (ng generate @angular/material:theme-color)
├── material-theme.scss         # mat.theme() — Roboto, density 0, light color scheme
├── styles.css                  # Tailwind import + shared global classes (.pb-*, .code, .status, .form-grid…)
├── environments/               # environment.HOST — backend base URL; ADMIN_API_KEY — X-Api-Key
└── app/
    ├── app.config.ts           # Router (withComponentInputBinding), HttpClient, Material Symbols font set
    ├── app.routes.ts           # One lazy loadComponent route per menu option, default → /agenda
    ├── model/                  # Interfaces per entity: read model + request types (+ small mappers)
    ├── services/               # GenericService<T, TCreate, TUpdate> + one service per entity (URL only)
    ├── store/                  # CrudStore / PagedCrudStore (both extend EntityStore) + one root store per entity
    ├── shared/                 # One folder per component (data-table, page-header, form-dialog, …) +
    │                           # commons/ (CrudPage, text), services/ (dialogs, notify, viewport), errors/
    └── pages/
        ├── layout/             # Toolbar + responsive mat-sidenav + <router-outlet>
        └── <entity>/           # <entity>.component (list page)
            └── <entity>-form/  # <entity>-form-dialog.component (create / edit dialog)
```

Entity folders: `agenda`, `location`, `profile`, `user`, `workarea`, `workstation`. Routes are plural
kebab-case (`/locations`, `/work-areas`, …) except `/agenda`.

## Core patterns (follow them exactly)

Every entity uses the same five layers. **Location is the reference implementation**; copy it when adding
an entity.

### Model (`model/<entity>.ts`)
- `export interface <Entity>` matches the backend response DTO. Ids are **UUID strings**.
- `export type <Entity>Request = Omit<<Entity>, 'id'>` or an explicit interface when the write model
  differs from the read model (Agenda embeds `workstation` / `location` / `userCreated` in responses but
  sends `workstationId` / `locationId` / `userIdCreated`; User has separate create and update types).
- Pure mapping helpers (e.g. `toAgendaRequest`) live next to the model and get a spec.

### Service (`services/<entity>.service.ts`)
- `@Service()` class extending `GenericService<T, TCreate, TUpdate>`. It only sets
  `` protected override url = `${environment.HOST}/api/v1/<plural-resource>` `` and adds endpoint-specific
  methods (e.g. `AgendaService.photoUrl()` / `getPhoto()` / `uploadPhoto()` / `deletePhoto()`,
  `UserService.changePassword()`).
- `@Service()` (Angular 22) is root-provided. Abstract bases use `@Service({ autoProvided: false })`.

### Store (`store/<entity>.store.ts`)
- `@Service()` class extending `CrudStore<T, TCreate, TUpdate>`, calling `super(inject(<Entity>Service))`.
- Exposes `$items`, `$loading`, `$error`, `$count`, `byId()`, `reload()`, and Promise-based `create()`,
  `update()`, `remove()` that reload the list on success.
- **A `404` on a list means "empty"** (the backend returns 404 for empty tables). `CrudStore` maps it to
  `[]`; keep that behavior.
- **Paged endpoints** (`?page=&pageSize=`, MN-62) use `PagedCrudStore` instead; today only Agenda. It adds
  `$page` (starts at 1), `$pageSize`, `goTo()`, `$sort` and `sort()`. To search or filter, override
  `filters()` (a method, because base fields are created first) and return only the parameters in use.
  `$items` is only the current page, `$total` the number of matches, `$count` the whole collection (one
  extra `pageSize=1` request while filtering), and there is no `byId()`. An empty list is a `200` there, so a `404` is a real error.
  Page types and sizes are in `model/paged-response.ts`.
- Stores are root singletons shared by pages, form selects and the sidenav counts. Don't provide them
  per component.

### List page (`pages/<entity>/<entity>.component.ts`)
- Extends `CrudPage<T>` and sets `store`, `formDialog`, `entityName` (lowercase singular) and `describe()`.
  `CrudPage` handles search query, create/edit dialogs, delete confirmation and snackbars.
- Template: `app-page-header` + `app-search-field` + `app-data-table` with a `TableColumn<T>[]` definition
  (`kind: 'code' | 'mono'` for styled values).

### Form dialog (`pages/<entity>/<entity>-form/<entity>-form-dialog.component.ts`)
- Extends `EntityFormDialog<T, TModel>`: a `model = signal<TModel>(…)` seeded from `this.item`, a
  `form = form(this.model, schema)` with `required` / `email` / `minLength` validators, and `persist()`
  that trims values and calls `store.update(id, body)` or `store.create(body)`.
- Wrap content in `<app-form-dialog-shell>`; use `.form-grid` (2 columns, 1 on phones), `.full` and
  `.section` classes from `styles.css`.
- Bind controls with `[formField]`. **Never set `value` / `disabled` attributes next to `[formField]`.**
- Dates use native `<input type="date">` so the model stays a string. Birthdate is sent as
  `yyyy-MM-ddT00:00:00Z`.

### Errors and feedback
- Backend errors are RFC 9457 `ProblemDetails`. Convert them with `httpErrorMessage()`
  (`shared/errors/http-error.ts`) and show them through `NotifyService.error()`. Never show raw error objects.
- Open dialogs through `DialogsService` (full-screen below 760 px), not `MatDialog` directly.

## Code style

- Standalone components, `inject()` (no constructor DI except `super(...)` in stores),
  `ChangeDetectionStrategy.OnPush`, new control flow (`@if`, `@for`, `@switch`). **No NgModules.**
- One file per responsibility: `<name>.component.ts` (`templateUrl` / `styleUrl`), `.html` and `.css`.
  No inline `template:` / `styles:`. Add the `.css` + `styleUrl` only when the component has styles of
  its own; never commit an empty `.css` (form dialogs have none: they use the global `.form-grid` /
  `.full` / `.section` classes from `styles.css`). `shared/` (MN-51) and `pages/` (MN-52) follow this
  rule; `shared/data-table` is the reference.
- `shared/` holds only folders (MN-40): each component in its own folder, base classes and pure helpers
  in `commons/`, root services in `services/`, HTTP error handling in `errors/`. No loose `.ts` files.
- Signals are prefixed with `$` when exposed as public/protected state (`$items`, `$isPhone`, `$navOpen`).
- Component members used only by the template are `protected`; injected dependencies are `private readonly`.
- JSDoc comment (`/** … */`) on every exported type, class and public method. The code documents
  everything; keep that up.
- Prettier: 100 columns, single quotes, Angular parser for HTML (`.prettierrc`). `.editorconfig`: 2 spaces.
- Styling: Material system tokens (`var(--mat-sys-primary)`, …), never hard-coded hex. Tailwind for
  flex/grid/gap. Keep component CSS small — budget is **4 kB warning / 8 kB error** per component; shared
  styles go in `src/styles.css`.
- Icons: `<mat-icon>` uses the **Material Symbols Outlined** font set (registered in `app.config.ts`).
- Accessibility: real `<button>` / `<a>`, `aria-label` on every icon button, touch targets ≥ 44 px.
- Form field labels (SonarQube "inputs should have a label", MN-53): every native `<input>` /
  `<textarea>` needs a label SonarQube can read in the template source, because it cannot see the
  `<label for>` that `mat-form-field` adds at runtime. Inside `mat-form-field`, give the `<mat-label>`
  an `id` (pattern `<entity>-<field>-label`) and put a static `aria-labelledby` with that id on the field.
  Without a `<mat-label>`, use a plain `aria-label` attribute (static text or `aria-label="{{ … }}"`),
  never `[attr.aria-label]`. Don't add `aria-labelledby` to `mat-select`: Material sets its own.
- `tsconfig` has `strict: false`, but write code as if it were strict (explicit types, no implicit `any`).

## Adding an entity (checklist)

1. **Model**: response interface + request type(s) in `model/`.
2. **Service**: `ng g s services/<name> --skip-tests`, extend `GenericService`, set `url`.
3. **Store**: extend `CrudStore`.
4. **Page**: `ng g c pages/<name> --skip-tests`, extend `CrudPage`, define columns.
5. **Form dialog**: `ng g c pages/<name>/<name>-form/<name>-form-dialog --skip-tests`, extend
   `EntityFormDialog` with a Signal Forms schema.
6. **Route + nav**: lazy route with a `title` in `app.routes.ts`, and a `NavItem` in
   `pages/layout/layout.component.ts` (Directory or Catalogs group).
7. Add specs for non-trivial logic (mappers, form validation/payload), run `ng build` and `ng test`, and
   update `README.md`.

## Workflow conventions

- Work is tracked by tickets with the prefix **`MN-xxx`**. The branch name is the ticket (e.g. `MN-15`).
- Ticket prompt: `.agents/promts/<TICKET>.md` (note the `promts` spelling). Plan / spec:
  `.agents/features/<TICKET>.md`. When asked to plan, write the plan there and stop for review before
  implementing.
- Commit and PR titles start with the ticket: `MN-15 — Phonebook: responsive Angular Material web app`.
- The backend's OpenAPI document (`http://localhost:5300/openapi/v1.json`) is the source of truth for field
  names, types and paths. If a ticket disagrees with it, follow the spec and list the differences.
- Don't commit `dist/`, `.angular/`, `node_modules/` or IDE folders. Don't add npm dependencies without
  saying so in the plan.
- CLI snippets live in `command.txt`.

## Gotchas

- `environment.development.ts` (used by `ng serve`) points to `http://localhost:5300` (backend Development).
  `environment.ts` (production build) points to `http://localhost:5305`, which is the backend's Production
  **HTTPS** port; the Production HTTP port is `5304`. Check before relying on a production build.
- The backend Swagger UI (`/swagger/index.html`) shows the MiasoftNanus.Backend sample and `/swagger/v1/swagger.json`
  returns 404. Use `/openapi/v1.json` or `/scalar`.
- `User.userName` is generated by the backend (read-only in the UI). The password is asked only on create
  (min 8 chars); `UserService.changePassword()` exists but has no screen yet.
- `User.states` is an integer enum: `1` = Active, `0` = Inactive (`USER_STATES` in `model/user.ts`).
- Agenda has no authentication context, so `userIdCreated` is picked from a user select in the form.
- Agenda list (MN-102): the backend searches, filters and sorts. `$query` is the text typed and `$search` the
  text sent, 300 ms later (`debounced()`, experimental in Angular 22; `whenStable()` does not wait for it, so
  specs wait `SEARCH_DEBOUNCE_MS`). The table gets `[serverPaged]="true"`, `[sort]` and `(sortChange)`. Its
  column keys are the backend's `sortBy` values: an unknown one answers `400`. Never send an empty
  `enabled=` or `locationId=` (`500` in Development).
- Agenda photos (MN-55): `pages/agenda/agenda-form/agenda-photo-field/` picks / previews / removes the
  photo and yields a `PhotoChange` (`keep` | `upload` | `remove`). The form dialog saves the contact
  first, then calls `AgendaStore.applyPhotoChange()`: `PUT /agendas/{id}` also writes `imagePath`, so the
  dialog sends the current `imagePath` unchanged and never runs the contact update after an upload. If
  only the photo step fails, `persist()` throws `PartialSaveError` (`shared/errors/`): the dialog closes
  without the success snackbar and shows "Contact saved, but the photo could not be updated: …".
- Avatars use `AgendaStore.photoUrl(entry)`, which adds `?v=<imagePath>` (a new file name on every upload)
  so replaced photos are not served from the browser cache.
- `DELETE /agendas/{id}/photo` and `DELETE /agendas/{id}` need `X-Api-Key` = `environment.ADMIN_API_KEY`
  (dev: `your-admin-token-dev`). The key ships in the bundle; it is a known limitation. Contact delete
  does not send it yet, so it answers 401.
- Deleting a record that is still referenced (e.g. a work area used by workstations) fails on the backend;
  the UI only shows the error message.
