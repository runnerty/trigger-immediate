<p align="center">
  <a href="http://runnerty.io">
    <img height="257" src="https://runnerty.io/assets/header/logo-stroked.png">
  </a>
  <p align="center">Smart Processes Management</p>
</p>

[![NPM version][npm-image]][npm-url] [![Downloads][downloads-image]][npm-url]
<a href="#badge">
<img alt="code style: prettier" src="https://img.shields.io/badge/code_style-prettier-ff69b4.svg">
</a>

# Immediate Trigger for [Runnerty]

Trigger for Runnerty internal testing use.

### Installation:

Through NPM. While Runnerty 4 is a prerelease, the version of the module for it is published with the tag `next`:

```bash
npm i @runnerty/trigger-immediate@next
```

You can also add modules to your project with the CLI of [runnerty] 4:

```bash
npx runnerty@next add @runnerty/trigger-immediate@next
```

This command installs the module in your project, adds example configuration in your [config.json] and creates an example plan of use.

If you have installed [runnerty] globally (`npm i -g runnerty@next`) you can include the module with this command:

```bash
runnerty add @runnerty/trigger-immediate@next
```

### Configuration:

Add in [config.json]:

```json
{
  "triggers": [
    {
      "id": "immediate",
      "type": "@runnerty-trigger-immediate"
    }
  ]
}
```

### Plan sample:

Add in [plan.json]:

```json
{
  "triggers": [
    {
      "id": "immediate"
    }
  ]
}
```

```json
{
  "triggers": [
    {
      "id": "immediate",
      "delay": "2s",
      "times": 2
    }
  ]
}
```

With the input and the custom values of its executions:

```json
{
  "triggers": [
    {
      "id": "immediate",
      "input_values": { "FILE": "sample.csv" },
      "custom_values": { "SOURCE": "immediate" }
    }
  ]
}
```

### Params:

| Param           | Default | Description                                                                                                     |
| :-------------- | :------ | :-------------------------------------------------------------------------------------------------------------- |
| `times`         | `1`     | How many times the chain is started. `0` does not start it                                                      |
| `delay`         | none    | Time before each start (`"2s"`, `"30d"`, or milliseconds). An empty one is none                                 |
| `input_values`  |         | The input of each execution, given as it is written (see below)                                                 |
| `custom_values` |         | Custom values of the executions: they replace the custom values of the chain with the same name (`@GV(SOURCE)`) |

The chain is started when Runnerty has loaded its plan. The trigger does not check calendars. A `times` that is not a whole number (zero or more), or a `delay` that is not a time (`"abc"`), is an error in the log of Runnerty, which names the chain, and the chain is not started; an error when the chain is started is logged too. An empty `times` or `delay` (an expression that gives nothing) is as one that is not given: one start, with no delay.

The chain is started once per run of Runnerty. With `pluginIsolation`, when the thread of the trigger is quarantined and Runnerty starts it again, the trigger does not start the chain again (it says so in the log), and the starts of `times` that had not been made are not made. When the supervisor of Runnerty starts a new engine (the previous one stopped unexpectedly), the plan is loaded again and the chain is started again, also with `general.scheduler.durable`.

`input_values` is the input of one execution, whatever it is: an object is the row that the `input` of the chain reads. A list is not split into one execution per item: the execution gets the whole list as its one row.

[Runnerty]: https://www.runnerty.io
[downloads-image]: https://img.shields.io/npm/dm/@runnerty/trigger-immediate.svg
[npm-url]: https://www.npmjs.com/package/@runnerty/trigger-immediate
[npm-image]: https://img.shields.io/npm/v/@runnerty/trigger-immediate.svg
[david-badge]: https://david-dm.org/runnerty/trigger-immediate.svg
[david-badge-url]: https://david-dm.org/runnerty/trigger-immediate
[config.json]: http://docs.runnerty.io/config/
[plan.json]: http://docs.runnerty.io/plan/
