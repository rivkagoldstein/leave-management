# AI Log

## Frontend foundation (Stage 4, part 1)

- **Node version:** the machine default (Node 26) is too new for Angular 17.3; all `npm`/`ng` commands were run with Node 20 via nvm.
- **`ng analytics disable` side effect:** it wrote a `cli.analytics` entry into `angular.json`. That hunk was removed before committing so only the `fileReplacements` change was committed.
- **Version-gated APIs avoided (no wrong attempt, by design):** newer patterns such as `effect()`, signal `input()` and `@let` are unstable or missing in Angular 17.3, so the component uses `signal()` for state, `inject(DestroyRef)` + `takeUntilDestroyed` for subscriptions, and a component-level enum reference (`LeaveStatus`) plus `Record<Enum, string>` label maps for the template.
