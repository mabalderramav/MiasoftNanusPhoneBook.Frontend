# Confirm Dialog Component

|             |                                                                       |
| ----------- | --------------------------------------------------------------------- |
| **Status**  | Implemented (in MN-15). This spec now documents the code; one gap is open (§8) |
| **Date**    | 2026-12-03 (first draft 2026-08-05)                                   |
| **Scope**   | `src/app/shared/confirm-dialog`, `src/app/shared/services/dialogs.service.ts` |
| **Affects** | `ConfirmDialogComponent`, `DialogsService.confirmDelete()`, `CrudPage.remove()` |

> Specification for the reusable Angular Material confirmation dialog, matched to this project's
> conventions (`AGENT.md`) and visual rules (`.agents/docs/design.md`).

---

# Part 1 — Specification

## 1. Problem

Every entity page (Agenda, Location, Profile, User, Work area, Workstation) must ask for
confirmation before a delete. If each feature built its own dialog, the code would be duplicated
and the dialogs would behave differently from page to page.

## 2. Goal

One standalone Angular Material dialog that shows a title, a message and Cancel / confirm actions,
and gives the caller a `boolean`. Pages never open it themselves. They call
`DialogsService.confirmDelete()`, which `CrudPage.remove()` already does for every entity.

## 3. Scope

In scope:

- A standalone component at `src/app/shared/confirm-dialog/confirm-dialog.component.ts`.
- Title, message and confirm label passed in as dialog data (`ConfirmDialogData`).
- Opened only through `DialogsService`. `confirmDelete(entityName, description)` builds the
  "Delete <entity>?" text.
- A destructive confirm button styled with the error tokens.
- The result normalized to `true` / `false`. Esc and a backdrop click count as `false`.

Out of scope:

- Icons or illustrations in the dialog.
- Internationalization. The UI text is English, as in the rest of the app.
- Non-destructive confirmations ("Discard changes?" and similar). The component already supports
  them through `confirmLabel`, but no `DialogsService` method exposes them yet. Add one when a feature
  needs it.
- A full-screen variant on phones. The dialog is small, so it stays a centered panel at every width.

## 4. Changes from the first draft

The 2026-08-05 draft was written without the codebase in view. The implementation follows the
project conventions instead:

| First draft | This project | Why |
| --- | --- | --- |
| `app/shared/components/confirm-dialog` | `app/shared/confirm-dialog` | `shared/` has no `components/` level. Its siblings are `avatar/`, `data-table/`, `page-header/` and the rest. |
| No custom title or message | `ConfirmDialogData { title; message; confirmLabel? }` via `MAT_DIALOG_DATA` | The text names the entity and the record ("Delete location?", `"LP-01" will be deleted permanently.`). |
| Injects `MatDialogRef`, `onNoClick()` closes with `false` | No `MatDialogRef`. Both buttons use `[mat-dialog-close]` | Less code. Esc and the backdrop close with `undefined`, and `DialogsService` maps anything other than `true` to `false`. |
| Consumers subscribe to `afterClosed()` | `DialogsService.confirmDelete()` returns `Promise<boolean>` (`firstValueFrom`) | `AGENT.md`: "Open dialogs through `DialogsService`, not `MatDialog` directly". Mutations are already `async`/`await`. |
| `standalone: true` | Not written | Components are standalone by default in Angular 22. |
| Default Material look | `matButton="filled"` + `.danger` (`--mat-sys-error` / `--mat-sys-on-error`) | design.md: destructive buttons use the error tokens. |
| Not stated | `ChangeDetectionStrategy.OnPush`, `protected readonly data`, JSDoc | `AGENT.md` code style. |

## 5. Decisions

- **Standalone component with separate template and styles.** Since MN-51 the markup lives in
  `confirm-dialog.component.html` and the single `.danger` rule in `confirm-dialog.component.css`
  (`templateUrl` / `styleUrl`), like every shared component. It stays well under the 4 kB budget.
- **Data comes in through `inject(MAT_DIALOG_DATA)`.** `data` is `protected readonly` because only
  the template reads it.
- **The buttons close the dialog declaratively.** Cancel uses `[mat-dialog-close]="false"` and
  confirm uses `[mat-dialog-close]="true"`. There is no `MatDialogRef` and no click handler.
- **`DialogsService` is the only entry point.** It owns the size and the entity wording, so pages
  stay declarative.
- **The confirm button gets initial focus (`cdkFocusInitial`).** design.md asks for this ("The
  confirm dialog focuses the confirm button"). See open question §9.1.
- **Material button API:** `matButton` (text) for Cancel and `matButton="filled"` for confirm, with
  `type="button"` on both.

## 6. Contract

### 6.1 Component

```ts
/** Data passed to {@link ConfirmDialogComponent}. */
export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string; // default 'Delete'
}
```

- Selector `app-confirm-dialog`. No `input()` and no `output()`. All configuration comes from
  `MAT_DIALOG_DATA`.
- Template: `h2[mat-dialog-title]`, then `mat-dialog-content` with the message, then
  `mat-dialog-actions align="end"` with Cancel and the confirm button.

| User action                  | `afterClosed()` value | `confirmDelete()` resolves |
| ---------------------------- | --------------------- | -------------------------- |
| Click the confirm button     | `true`                | `true`                     |
| Click **Cancel**             | `false`               | `false`                    |
| Press Esc / click backdrop   | `undefined`           | `false`                    |

### 6.2 Service

```ts
/** Asks the user to confirm a delete. Resolves `true` when confirmed. */
confirmDelete(entityName: string, description: string): Promise<boolean>
```

- Title: `Delete ${entityName}?`. `entityName` is the page's lowercase singular, e.g. "work area".
- Message: `"${description}" will be deleted permanently.`. `description` comes from
  `CrudPage.describe(item)`.
- Width: `min(420px, calc(100vw - 32px))`.

### 6.3 Consumer (already wired)

```ts
// CrudPage.remove()
if (!(await this.dialogs.confirmDelete(this.entityName, this.describe(item)))) return;
await this.store.remove(item.id); // then the snackbar reports success, or the error is shown
```

## 7. Acceptance criteria

- [x] The component is at `src/app/shared/confirm-dialog/confirm-dialog.component.ts`.
- [x] It is standalone (the default), `OnPush`, with selector `app-confirm-dialog`.
- [x] It imports only `MatDialogModule` and `MatButtonModule`.
- [x] Title, message and confirm label come from `ConfirmDialogData`. The label defaults to "Delete".
- [x] **Cancel** closes the dialog with `false`, and the confirm button closes it with `true`.
- [x] Esc or a backdrop click makes `confirmDelete()` resolve `false`.
- [x] The confirm button has `cdkFocusInitial`.
- [x] The confirm button uses `--mat-sys-error` / `--mat-sys-on-error` (design.md, "Error" and "Buttons").
- [x] It is opened only through `DialogsService.confirmDelete()`, at `min(420px, 100vw − 32px)`.
- [x] Every entity page deletes through `CrudPage.remove()`, so they all share this dialog.
- [ ] Unit specs cover the component and `confirmDelete()` (§8).
- [ ] `ng build` and `ng test` pass once the specs are added.

## 8. Remaining work

**Add `src/app/shared/confirm-dialog/confirm-dialog.component.spec.ts`** (Vitest, jsdom).
Follow the existing `location-form-dialog.component.spec.ts`:

1. The component renders `data.title` and `data.message`.
2. The confirm label is "Delete" by default and `data.confirmLabel` when one is given.
3. With a `MatDialogRef` spy, clicking Cancel calls `close(false)` and clicking confirm calls `close(true)`.
4. `DialogsService.confirmDelete('location', 'LP-01')`, with `MatDialog.open` stubbed to return
   `afterClosed()` as `of(true)`, `of(false)` or `of(undefined)`, resolves `true`, `false` and
   `false`. Check that the title and message passed to `open` are "Delete location?" and
   `"LP-01" will be deleted permanently.`.

No production code changes are needed.

## 9. Open questions

1. **Initial focus on a destructive action.** Focusing Delete means pressing Enter right away
   deletes the record. Material's guidance for destructive confirmations is to focus the safe action
   (Cancel). design.md currently asks for focus on confirm. If that changes, move `cdkFocusInitial` to
   Cancel and update design.md ("Dialogs" and "Focus") at the same time.
2. **Generic `confirm()`.** Should `DialogsService` get a general
   `confirm(data: ConfirmDialogData)` now, or only when a non-delete confirmation is needed? The
   recommendation is to wait for a real use.
