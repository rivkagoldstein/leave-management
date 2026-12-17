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
