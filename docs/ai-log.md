# AI Log

## Frontend foundation (Stage 4, part 1)

- **Node version:** the machine default (Node 26) is too new for Angular 17.3; all `npm`/`ng` commands were run with Node 20 via nvm.
- **`ng analytics disable` side effect:** it wrote a `cli.analytics` entry into `angular.json`. That hunk was removed before committing so only the `fileReplacements` change was committed.
- **Version-gated APIs avoided (no wrong attempt, by design):** newer patterns such as `effect()`, signal `input()` and `@let` are unstable or missing in Angular 17.3, so the component uses `signal()` for state, `inject(DestroyRef)` + `takeUntilDestroyed` for subscriptions, and a component-level enum reference (`LeaveStatus`) plus `Record<Enum, string>` label maps for the template.

## Leave request form and store (Stage 4, part 2)

- **Date serialization:** the obvious first idea, `date.toISOString().slice(0, 10)`, was rejected: it converts to UTC first, so in timezones east of UTC (e.g. UTC+2/+3) a datepicker value of local midnight becomes the previous day. Replaced with a local `formatIsoDate()` built from `getFullYear/getMonth/getDate`, with specs around midnight.
- **Day count:** subtracting two `Date`s and dividing by 24h gives fractional days across a DST change. The helper compares UTC midnights of the local calendar days instead; a spec covers the March DST switch.
- **`@else if (...; as x)` is not valid in Angular 17.3** ("as" is only allowed on the primary `@if` block). The first template draft used it for the day count and the list's error message; it failed the build and was rewritten to read the signal directly.
- **`mat-table` cell rows are `any`:** with `strictTemplates`, `typeLabels[r.type]` failed because `let r` in `*matCellDef` is untyped. Instead of casting, a small `TypedCellDefDirective` (`*matCellDef="let r; rowsOf: requests()"`) adds a template context guard; verified by a deliberate typo that the compiler now rejects.
- **Spec typing:** `new HttpErrorResponse({ status: 0 })` in a helper typed as `HttpStatusCode` did not compile (0 is not an enum member); the helper takes `number`.
- **Validators on purpose left out:** no "start date in the future" validator, since past dates are allowed by the backend rules.

## Approve/reject feedback (Stage 4, part 3)

- **Pending state:** a first draft kept a single `approving` boolean on the component, which put every row's button into a spinner at once. Replaced with a `Set<number>` of in-flight ids in the store, set and cleared inside `defer`/`finalize`, so a cancelled or failed call also clears it.
- **Approve and reject share one path:** instead of two copies of the pending/replace/error logic, the store has a private `decide(id, call)` and the component a single `decide()` that maps success and errors to a snackbar.
- **Error messages:** fixed strings per status were the first idea; once the backend contract settled, 400/409 show the server's `detail` (e.g. the balance no longer fits) and fall back to the fixed text when it is missing. 404 and anything else stay fixed.

## Web authentication and roles (Stage 5)

- **Store reload after logout:** the first draft of `load()` unsubscribed the previous call after setting `loading` to true; the old call's `finalize` then switched the new spinner off. The unsubscribe now happens first. Unsubscribing on logout also stops a late response from showing the previous user's requests.
- **Employee select in the dialog:** the first spec read the disabled `mat-select`'s text straight after the employees response and got an empty string; mat-select resolves the selected option's label asynchronously, so the spec awaits `whenStable()` first.
- **Shared 401/403 mapping:** instead of adding 401/403 cases twice, `server-error-messages.ts` gained `authErrorMessage()` and an exported `problemDetail()`, used by both the dialog's mapping and `decisionErrorMessage`.
- **Token scope:** the interceptor matches `apiBaseUrl` exactly or followed by `/`, not a plain `startsWith(apiBaseUrl)`, which would also match a host like `localhost:5080/api.attacker.com`. A spec covers it.
