# Design Guidelines

## Purpose

Define the visual standards for the Angular application using Angular Material.

This file describes what the code does today. The sources of truth are `src/material-theme.scss`,
`src/_theme-colors.scss` (generated, do not hand-edit), `src/styles.css` and the components in
`src/app/shared/`. If you change one of them, update this file too.

---

# Theme

* **Theme Type**: Material Design 3 (M3), **light only**. `body { color-scheme: light; }` in
  `src/material-theme.scss`. There is no dark mode yet. Switching to `light dark` would enable it
  because every style reads system tokens.
* **Engine**: Angular Material 22 `mat.theme()` Sass mixin applied on `html`. It emits the
  `--mat-sys-*` CSS custom properties. Palettes come from
  `ng generate @angular/material:theme-color` → `src/_theme-colors.scss`. Tailwind CSS 4 (PostCSS)
  is loaded in `styles.css` **for layout utilities only**, never for color.
* **Primary Color**: Teal, seed `#00796b`. M3 tone 40 = `#006b5e` (`--mat-sys-primary`), tone 90 =
  `#97f3e2` (`--mat-sys-primary-container`).
* **Secondary Color**: Desaturated teal-gray, generated from the seed. Tone 40 = `#44655e`, tone 90 =
  `#c6eae1` (`--mat-sys-secondary-container`).
* **Tertiary Color**: Violet, generated. Tone 40 = `#695392`, tone 90 = `#ebddff`. It is declared in the
  theme but no component uses it on purpose today.
* **Surface Colors**: Built from the neutral palette (green-tinted grays). Surface ≈ `#f6faf8`
  (N98), surface-container-lowest `#ffffff`, surface-container-high ≈ `#e5e9e7` (N92).
* **Error Color**: M3 default red. Tone 40 = `#ba1a1a` (`--mat-sys-error`), tone 90 = `#ffdad6`
  (`--mat-sys-error-container`).
* **Density**: `0` (Material default). Do not lower it. Touch targets must stay ≥ 44 px.

---

# Color Palette

Always reference colors through `var(--mat-sys-*)` tokens. **Never hard-code hex values** in
component styles. The hex values below are for reference only. The one documented exception is
`AvatarComponent` (see Neutral Colors).

## Brand Colors

* **Primary**: `--mat-sys-primary` / `--mat-sys-on-primary`. Used for the top app bar, filled
  buttons, FAB, active nav item, form section titles (`.form-grid .section`), mail links, and the
  "on" dot of `.status`. `--mat-sys-primary-container` / `on-primary-container` is used for the
  enabled `.status.on` pill.
* **Secondary**: `--mat-sys-secondary-container` / `--mat-sys-on-secondary-container`. Used for the
  `.code` badge (entity codes, location codes).

## Semantic Colors

* **Success**: No dedicated token. Success is shown with a neutral snackbar (`NotifyService.success`,
  3 s, "OK" action) and with the primary-container `.status.on` pill for "Enabled". Do not add a
  green color. Use primary.
* **Warning**: Not defined and not used. If one is needed, propose a tertiary-based token first
  instead of adding a new hue.
* **Error**: `--mat-sys-error-container` / `--mat-sys-on-error-container` for inline error banners
  (data table, Agenda cards view). `--mat-sys-error` / `--mat-sys-on-error` for destructive buttons
  (`.danger` in `ConfirmDialogComponent`). Field errors use `<mat-error>` (theme default).

## Neutral Colors

* **Background**: `--mat-sys-surface` on `body`. The main content area under the sidenav uses
  `--mat-sys-surface-container-lowest` (white).
* **Surface**: `--mat-sys-surface` for table surfaces and cards (`mat-card appearance="outlined"`).
  `--mat-sys-surface-container-high` for the neutral/off `.status` pill.
* **Border**: `--mat-sys-outline-variant` for the sidenav right border, data-table frame, `.tag`
  outline and phone-list row separators. `--mat-sys-outline` for the off-state `.status .dot`.
* **Text Secondary**: `--mat-sys-on-surface-variant` for counts, breadcrumbs, descriptions, empty
  states, form hints, sublines, `<dt>` labels. Primary text is `--mat-sys-on-surface`.
* **Avatar tones (exception)**: `AvatarComponent` picks one of six hard-coded tonal pairs (blue,
  orange, green, purple, pink, olive at ~tone 90 / tone 10) from a hash of the name. These are
  identity colors, not theme colors. Keep the list in that component only.

---

# Typography

Use the M3 type-scale tokens with the `font` shorthand (`font: var(--mat-sys-title-medium)`), not
raw `font-size` / `font-weight` values.

* **Font Family**: **Roboto** (300/400/500/700) for UI, set through `mat.theme((typography: Roboto))`.
  **Roboto Mono** (400/500) for codes, phone numbers and extensions (`.code`, `.mono`, 13 px).
  Both load from Google Fonts in `src/index.html`. Icons: **Material Symbols Outlined**, registered as
  the default `<mat-icon>` font set in `app.config.ts`.
* **Headings**: Page title `h1` → `--mat-sys-headline-medium`. App bar brand →
  `--mat-sys-title-large`. Agenda card name `h2` → `--mat-sys-title-medium`. Form section titles and
  phone-list names → `--mat-sys-title-small`. Dialog titles use `mat-dialog-title` with a leading icon.
* **Body Text**: `--mat-sys-body-medium` (set on `body`). `--mat-sys-body-small` for secondary lines
  (person subline, card role, form hint).
* **Labels**: `--mat-sys-label-medium` for breadcrumbs (uppercase, `letter-spacing: 0.06em`), nav
  counts, `.status` pills and `.tag`s. Form field labels come from `<mat-label>`.
* **Buttons**: Material defaults (label-large, sentence case). Labels are verbs plus nouns: "New
  contact", "Save changes", "Create contact", "Delete", "Cancel", "Retry". While saving, the label
  becomes "Saving…".

---

# Spacing & Layout

* **Spacing Scale**: 4 px base. Values used: 2, 4, 6, 8, 12, 16, 24, 32, 48 px. Common choices: 16 px
  for gaps between page blocks and grid cells, 8–12 px inside rows, and 24 px page padding on desktop
  (16 px on phones, with 96 px bottom padding to clear the FAB). Content is capped at
  `max-width: 1400px`, centered. Use Tailwind `flex` / `grid` / `gap-*` utilities or the shared
  classes in `styles.css`.
* **Border Radius**: 12 px for the data-table surface and pill `.status`. 8 px for inline error
  banners. 6 px for `.code` and `.tag` badges. 50 % for avatars and status dots. 0 for full-screen
  dialogs on phones (`.pb-dialog-fullscreen`). Material components keep their M3 shape tokens.
* **Elevation (Shadows)**: Mostly flat. Prefer outlined surfaces (borders) over shadows. Only the top
  app bar uses `--mat-sys-level2`. Cards use `appearance="outlined"`. Dialogs, menus, snackbars and
  the FAB use Material defaults.
* **Responsive Breakpoints**: A single breakpoint at **760 px**.
  `ViewportService.$isPhone` (`(max-width: 759.98px)`, CDK `BreakpointObserver`) drives template
  changes. CSS uses `@media (max-width: 759px)` / `759.98px`. On phones: the sidenav becomes an overlay
  (closed by default), the "New …" button becomes a FAB, form dialogs open full screen, `.form-grid`
  collapses to one column, Agenda shows a compact call list, and the quick-filter chips scroll
  horizontally. On desktop: a 280 px side-mode sidenav is open by default, and Agenda offers a Cards or
  Table toggle (stored in `localStorage` as `pb.agenda.view`). Tables scroll horizontally below their
  `minWidth` (560–1280 px).

---

# Angular Material Components

Component usage as actually implemented in the codebase:

* **Buttons**: `matButton="filled"` for the primary action ("New …" in the page header, Save/Create
  in dialogs, confirm Delete). Plain `matButton` (text) for Cancel and Retry. `matIconButton` for row
  actions (edit, delete), call links, the menu toggle and the search clear button, always with
  `aria-label`. `matFab` with `add` for the creation action on phones (fixed, bottom-right 16/24 px).
  The destructive confirm button overrides `--mat-button-filled-container-color` with
  `--mat-sys-error`. `mat-button-toggle-group` (with `hideSingleSelectionIndicator`) for the Agenda
  Cards/Table switch.
* **Form Fields**: `mat-form-field` with the default **fill** appearance in form dialogs, laid out
  with `.form-grid` (two columns, one on phones, `.full` and `.section` rows). The search box is
  `appearance="outline"` with `subscriptSizing="dynamic"`, a search prefix icon and a clear suffix
  button. Controls: `matInput` (text, email, tel, native `type="date"`), `mat-select` + `mat-option`
  for foreign keys (with a `mat-hint` when the catalog is empty), `mat-slide-toggle` for booleans
  (inside `.toggle-row`). Bound with Signal Forms `[formField]`. Errors show the first message via
  `<mat-error>`.
* **Cards**: `mat-card appearance="outlined"`, used only by Agenda's cards view. Responsive grid of
  `minmax(300px, 1fr)` with 16 px gap. Layout inside a card: header (avatar 48 px, name, role, status
  pill), tags row (`.code`, `.tag`), a `<dl>` of phone lines, then a footer with the mail link and
  edit/delete icon buttons.
* **Dialogs**: `MatDialog`, always opened through `DialogsService`, never directly. Form dialogs
  are `min(720px, 100vw − 32px)` wide on desktop and full screen on phones, with focus on the first
  tabbable element. Their content is wrapped in `<app-form-dialog-shell>`: title with icon, the hint
  "Fields marked * are required.", Cancel and Save actions aligned to the end, and Enter submits.
  Confirmations use `ConfirmDialogComponent` (`min(420px, 100vw − 32px)`): title "Delete <entity>?",
  the message, Cancel, and Delete with `cdkFocusInitial`.
* **Tables**: Everything goes through `<app-data-table>`: `mat-table` + `MatTableDataSource`,
  `matSort` on every column, `mat-paginator` (5/10/25, default 5, first/last buttons), a sticky header,
  and an "Actions" column (112 px, right-aligned edit/delete). Columns are declared as
  `TableColumn<T>[]` with `kind`: `text` (default), `code` (`.code` badge), `mono` (`.mono`),
  `status` (`.status` pill with dot) or `person` (36 px avatar plus name and subline). It lives in an
  outlined 12 px-radius surface with horizontal scroll. Do not show ID columns (MN-16).
* **Navigation**: `mat-toolbar` app bar (primary background, menu button, `contact_phone` brand icon,
  "MiasoftNanus Phonebook"). `mat-sidenav-container` with `mat-nav-list` grouped by `matSubheader`
  ("Directory": Agenda; "Catalogs": Locations, Profiles, Users, Work areas, Workstations), separated by
  `mat-divider`. Each item has a leading icon, a title and a record count (`matListItemMeta`, shown when
  > 0). The active route uses `[activated]` and `aria-current="page"`. Page header: uppercase
  > breadcrumb (Directory/Catalogs), `h1`, description and the create action.
* **Snackbars**: `MatSnackBar` only through `NotifyService`. `success(msg)` lasts 3 s with an "OK"
  action, for "<Entity> created/updated/deleted". `error(err)` lasts 6 s with "Close" and
  `politeness: 'assertive'`, and its message always comes from `httpErrorMessage()` (ProblemDetails →
  readable text). Never show raw error objects.
* **Progress Indicators**: `mat-progress-bar mode="indeterminate"` at the top of the data-table
  surface (or above Agenda cards) while a list loads, with `aria-label="Loading"`. Spinners are not
  used. Save buttons disable and show "Saving…" instead.
* **Chips**: `mat-chip-listbox` / `mat-chip-option` for Agenda quick filters (All, Enabled, one chip
  per location code).

---

# Component States

* **Default**: Material M3 defaults driven by system tokens. Custom pills: `.status` is neutral
  (surface-container-high, outline dot). `.status.on` is primary-container with a primary dot.
* **Hover**: Material state layers (buttons, list items, table sort headers, chips). No custom hover
  styles. Do not add any.
* **Focus**: Material focus indicators and state layers. Dialogs autofocus the first tabbable
  control. The confirm dialog focuses the confirm button. Do not remove outlines.
* **Active**: The current nav item uses `mat-list-item [activated]` (secondary-container highlight)
  and `aria-current="page"`. The selected chip and toggle use Material's selected styling.
* **Disabled**: The Save button is `[disabled]` while saving. Controls bound with `[formField]` get
  their disabled state from the Signal Forms schema. Never set a `disabled` attribute next to
  `[formField]`. A disabled *record* (Agenda `enabled = false`) shows a neutral "Disabled" `.status`.
* **Loading**: An indeterminate progress bar plus "Loading…" in the table's empty row. In dialogs the
  label switches to "Saving…" and repeated submits are ignored.
* **Error**: Load errors show an inline banner with `role="alert"` (error-container, `error` icon,
  message, "Retry"). Save and delete errors use the assertive error snackbar. Field validation shows
  `<mat-error>` with the schema message (required, email, minLength). Empty states have centered
  on-surface-variant text: "No records yet." or "No records match "…"." (Agenda: "No contacts yet." /
  "No contacts match the current filters.").

---

# Accessibility

* **Color Contrast**: M3 tonal pairs (`X` / `on-X`, `X-container` / `on-X-container`) give WCAG AA
  contrast. Always pair a background token with its matching `on-*` token. Avatar tone pairs are
  tone 90 on tone 10. Status is never shown by color alone: the pill always has text
  ("Enabled"/"Disabled").
* **Keyboard Navigation**: Use real `<button>` and `<a>` elements only (the phone-list row is a
  `<button class="phone-main">`). Enter submits form dialogs. Esc closes dialogs. The table supports
  keyboard sort and pagination. On phones the overlay sidenav closes after navigation.
* **Focus Indicators**: Keep Material's built-in focus rings and state layers. Dialog focus is managed
  with `autoFocus: 'first-tabbable'` and `cdkFocusInitial`.
* **Screen Reader Support**: `aria-label` on every icon button, including the record name ("Edit Ana
  Gutiérrez", "Call …", "Clear search"). `aria-expanded` on the menu toggle. `nav aria-label="Main"`
  and `aria-current="page"`. Tables, paginators, chip listboxes and toggle groups have `aria-label`.
  Decorative icons and avatar initials are `aria-hidden="true"`, and photos use `alt=""`. Error
  banners use `role="alert"`, and error snackbars are assertive. `<html lang="en">`. Touch targets are
  ≥ 44 px.

---

# Design Principles

* **Consistency**: Every catalog page has the same structure: `app-page-header` → `.pb-toolbar`
  (search + count) → `app-data-table`, plus a form dialog in `app-form-dialog-shell`. Location is the
  reference implementation. Copy, labels and snackbar messages follow the same patterns.
* **Reusability**: Shared building blocks live in `src/app/shared/` (page header, search field, data
  table, avatar, form-dialog shell, confirm dialog, dialogs/notify/viewport services, `CrudPage`,
  `EntityFormDialog`). Cross-component classes (`.pb-toolbar`, `.pb-count`, `.pb-spacer`, `.code`,
  `.mono`, `.status`, `.form-grid`, `.pb-dialog-fullscreen`) live in `src/styles.css` to keep each
  component under its style budget (4 kB warning / 8 kB error).
* **Accessibility**: This is a baseline requirement, not an extra (see above). Every new interactive
  element needs a semantic element, an accessible name and a ≥ 44 px target.
* **Responsive Design**: Mobile-aware from the start with one 760 px breakpoint. Phones get dedicated
  patterns (overlay nav, FAB, full-screen dialogs, call list with `tel:` links) instead of shrunken
  desktop layouts. Use `ViewportService.$isPhone` for structural changes and CSS media queries for
  styling.
* **Material Design Compliance**: Use Angular Material M3 components and `--mat-sys-*` tokens (color,
  type scale, elevation). Customize only through component tokens (e.g.
  `--mat-button-filled-container-color`), never by overriding internal MDC classes. The only existing
  exception is the phone chip scroll (`::ng-deep .mdc-evolution-chip-set__chips`). Tailwind is for
  layout only.
