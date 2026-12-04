# @runnerty/trigger-immediate changelog

## 4.0.0 (unreleased)

Version for Runnerty 4.

- **`@runnerty/module-core` 4** (interpreter 4): its params are interpreted with `@runnerty/interpreter-core` 4. The expressions keep their meaning; a param that is only an expression keeps the type of its result (`"@ADD(2,3)"` is the number `5`).
- **Written in TypeScript.** The package is compiled to CommonJS (`dist/`) and published with its declarations. It needs Runnerty 4, which loads a module by the `main` of its package.
- It has tests now (`npm test`).

### Bug fixes

- **`times: 0` does not start the chain.** It started it once, as if `times` had not been given. A `times` that is not a whole number (zero or more) is an error in the log, and the chain is not started (it was not started either, without a word).
- **An error when the chain is started is logged.** The error was not caught (the start was not waited for): it was an unhandled promise rejection, which can stop Node.js, instead of the error in the log of Runnerty.
- **schema.json describes `times`, `delay`, `input_values` and `custom_values`** (it only had `id`: a `delay` that was an object, or a `times` that was a list, was accepted when the plan was loaded), and the README has `input_values` and `custom_values`.
