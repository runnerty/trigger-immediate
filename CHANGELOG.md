# @runnerty/trigger-immediate changelog

## 4.0.0-alpha.0 (10/12/2026)

Version for Runnerty 4.

- **Node.js 24.15.0 or later** (`^24.15.0 || >=26.0.0`), as Runnerty 4: the package declares it in `engines`, so npm warns when it is installed on an older Node.
- **`@runnerty/module-core` 4** (interpreter 4): its params are interpreted with `@runnerty/interpreter-core` 4. The expressions keep their meaning; a param that is only an expression keeps the type of its result (`"@ADD(2,3)"` is the number `5`).
- **Written in TypeScript.** The package is compiled to CommonJS (`dist/`) and published with its declarations. It needs Runnerty 4, which loads a module by the `main` of its package.
- It has tests now (`npm test`).

### Bug fixes

- **The chain is not started again when Runnerty starts the plugin again after its quarantine** (`pluginIsolation`). Its start ran again in the new thread, as if it were new, and it started the chain once more in each restart (a payment made twice). Runnerty 4 tells the trigger (`runtime.restarted`), and the trigger says in the log that it does not start it again; the starts of `times` that had not been made are not made. A new engine started by the supervisor of Runnerty still starts the chain again: the README says so.
- **`times: 0` does not start the chain.** It started it once, as if `times` had not been given. A `times` that is not a whole number (zero or more) is an error in the log, and the chain is not started (it was not started either, without a word).
- **An error when the chain is started is logged.** The error was not caught (the start was not waited for): it was an unhandled promise rejection, which can stop Node.js, instead of the error in the log of Runnerty.
- **schema.json describes `times`, `delay`, `input_values` and `custom_values`** (it only had `id`: a `delay` that was an object, or a `times` that was a list, was accepted when the plan was loaded), and the README has `input_values` and `custom_values`.
- **A `delay` that is not a time is an error in the log, which names the chain, and the chain is not started.** `"delay": ""` (an expression that gives nothing) made the start fail with an error that named neither the chain nor the trigger, and the chain was never started; `"abc"` started it at once, without a word. An empty `delay` is now none, as an empty `times` is one start.
- **A `delay` longer than about 24.8 days is waited in whole.** `"30d"` started the chain at once (with a warning of Node.js: its timers cannot wait longer); it is now waited with several timers, one after the other.
- The README and schema.json say what `input_values` is: the input of one execution, whatever it is. A list is not split into one execution per item, it is the one row of the execution (as it was).
- **The README installs the version for Runnerty 4.** It said `npm i @runnerty/trigger-immediate` and `npx runnerty add @runnerty/trigger-immediate`, which install the version for Runnerty 3 while Runnerty 4 is a prerelease (its modules are published with the tag `next`, and `npx runnerty` ran Runnerty 3): it says `@next` now, with the CLI of Runnerty 4 (`npx runnerty@next add`).
