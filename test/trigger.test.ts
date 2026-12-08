import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
// (a devDependency: it is only used by these tests, to check params as Runnerty does)
import Ajv from 'ajv';
import type { Runtime } from '@runnerty/module-core';
import TriggerImmediate = require('../src/index');

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

function build(
  params: Record<string, unknown>,
  runtime: Runtime = { plan: {} },
  queueChain?: (...args: unknown[]) => unknown
) {
  const queued: unknown[][] = [];
  const logs: unknown[][] = [];
  const chain = { id: 'CHAIN', values: () => ({}), error: () => {} };
  const trigger = new TriggerImmediate({
    chain,
    params: { id: 'immediate_default', config: {}, ...params },
    runtime,
    logger: { log: (...args: unknown[]) => logs.push(args) },
    queue: { queueChain: queueChain || ((...args: unknown[]) => queued.push(args)) },
    // (it does not look at the calendars)
    checkCalendar: () => false
  });
  return { trigger, chain, queued, logs };
}

describe('trigger immediate', () => {
  it('starts the chain once, with its input and its custom values', async () => {
    const { trigger, chain, queued } = build({ input_values: { row: 1 }, custom_values: { ENV: 'test' } });
    await trigger.start();
    assert.equal(queued.length, 1);
    assert.equal(queued[0][0], chain);
    assert.deepEqual(queued[0][1], [{ row: 1 }]);
    assert.deepEqual(queued[0][2], { ENV: 'test' });
  });

  it('input_values is the input of one execution, whatever it is: a list is not split into executions', async () => {
    const { trigger, queued } = build({ input_values: [{ row: 1 }, { row: 2 }] });
    await trigger.start();
    assert.equal(queued.length, 1);
    // (Runnerty starts one execution per item of what it is given: here the one item is the whole list)
    assert.deepEqual(queued[0][1], [[{ row: 1 }, { row: 2 }]]);
  });

  it('starts it as many times as it says, waiting its delay before each one', async () => {
    const { trigger, queued } = build({ times: 3, delay: '40ms' });
    const started = Date.now();
    await trigger.start();
    assert.equal(queued.length, 3);
    assert.ok(Date.now() - started >= 100, 'it did not wait between the starts');
  });

  it('waits until the plan is loaded', async () => {
    const runtime: Runtime = {};
    const { trigger, queued } = build({}, runtime);
    const starting = trigger.start();
    await sleep(60);
    assert.equal(queued.length, 0);
    runtime.plan = {};
    await starting;
    assert.equal(queued.length, 1);
  });

  // In a plugin thread that Runnerty started again after its quarantine, its start ran again: the chain was started
  // once more in each restart.
  it('does not start the chain again when its plugin was started again (runtime.restarted)', async () => {
    const { trigger, queued, logs } = build({ times: 2 }, { plan: {}, restarted: true } as Runtime);
    await trigger.start();
    await sleep(20);
    assert.equal(queued.length, 0);
    assert.equal(logs.length, 1);
    assert.equal(logs[0][0], 'warn');
    assert.match(String(logs[0][1]), /chain CHAIN: its plugin was started again after a quarantine/);
  });

  it('times: 0 does not start the chain', async () => {
    const { trigger, queued, logs } = build({ times: 0 });
    await trigger.start();
    await sleep(20);
    assert.equal(queued.length, 0);
    assert.deepEqual(logs, []);
  });

  it('times as a text (the result of an expression) is read as a number', async () => {
    const { trigger, queued } = build({ times: '3' });
    await trigger.start();
    assert.equal(queued.length, 3);
  });

  it('times that is not a number: an error says so, and the chain is not started', async () => {
    for (const times of ['many', -1, 1.5]) {
      const { trigger, queued, logs } = build({ times });
      await trigger.start();
      await sleep(20);
      assert.equal(queued.length, 0, String(times));
      assert.equal(logs.length, 1, String(times));
      assert.equal(logs[0][0], 'error');
      assert.match(String(logs[0][1]), /CHAIN.*times/);
    }
  });

  it('a delay that cannot be read: an error says so, and the chain is not started', async () => {
    for (const delay of ['abc', '5 parsecs', '  ', true]) {
      const { trigger, queued, logs } = build({ delay, times: 2 });
      // (it does not fail either: Runnerty does not wait for the start of a trigger)
      await trigger.start();
      await sleep(20);
      assert.equal(queued.length, 0, String(delay));
      assert.equal(logs.length, 1, String(delay));
      assert.equal(logs[0][0], 'error');
      assert.match(String(logs[0][1]), /CHAIN.*delay/);
      assert.ok(String(logs[0][1]).includes(String(delay)), String(logs[0][1]));
    }
  });

  it('an empty delay (an expression that gives nothing) is no delay, as one that is not given', async () => {
    for (const delay of ['', null, undefined, 0, '0']) {
      const { trigger, queued, logs } = build({ delay });
      const started = Date.now();
      await trigger.start();
      assert.equal(queued.length, 1, String(delay));
      assert.deepEqual(logs, [], String(delay));
      assert.ok(Date.now() - started < 100, String(delay));
    }
  });

  it('a delay longer than a timer of Node (about 24.8 days) is waited in whole, with several timers', async () => {
    // (a timer that is longer fires at once: the chain started at once, with a warning of Node)
    const MAX_TIMER = 2 ** 31 - 1;
    const timers: number[] = [];
    const fake = mock.method(globalThis, 'setTimeout', ((done: () => void, time: number) => {
      timers.push(time);
      setImmediate(done);
      return {} as NodeJS.Timeout;
    }) as unknown as typeof setTimeout);
    try {
      const { trigger, queued, logs } = build({ delay: '30d' });
      await trigger.start();
      assert.deepEqual(logs, []);
      assert.equal(queued.length, 1);
      assert.ok(timers.length >= 2, `timers: ${timers}`);
      assert.ok(
        timers.every(time => time > 0 && time <= MAX_TIMER),
        `a timer longer than Node can wait: ${timers}`
      );
      assert.equal(
        timers.reduce((sum, time) => sum + time, 0),
        30 * 24 * 3600 * 1000
      );
    } finally {
      fake.mock.restore();
    }
  });

  it('a long delay does not start the chain at once', async () => {
    const MAX_TIMER = 2 ** 31 - 1;
    const timers: number[] = [];
    // (the timers are recorded, not run: nothing must start while they wait)
    const fake = mock.method(globalThis, 'setTimeout', ((_done: () => void, time: number) => {
      timers.push(time);
      return {} as NodeJS.Timeout;
    }) as unknown as typeof setTimeout);
    const { trigger, queued } = build({ delay: '30d' });
    try {
      void trigger.start();
      await new Promise(resolve => setImmediate(resolve));
    } finally {
      fake.mock.restore();
    }
    await sleep(30);
    assert.equal(queued.length, 0, 'the chain started before its delay');
    assert.deepEqual(timers, [MAX_TIMER]);
  });

  it('an error when the chain is started is logged: it is not an unhandled rejection', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown): void => void unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    try {
      const { trigger, logs } = build({ times: 2 }, { plan: {} }, () => {
        throw new Error('the queue is broken');
      });
      await trigger.start();
      await sleep(50);
      assert.deepEqual(unhandled, []);
      assert.equal(logs.length, 2);
      assert.equal(logs[0][0], 'error');
      assert.match(logs[0].slice(1).join(' '), /triggerImmediate.*CHAIN.*the queue is broken/);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });
});

describe('schema', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'schema.json'), 'utf8'));
  const validate = new Ajv({ strict: false, allErrors: true, allowUnionTypes: true }).compile(
    schema.definitions.params
  );
  // (Runnerty checks the params with the config of the trigger and its type in them)
  const valid = (params: Record<string, unknown>): boolean =>
    validate({
      id: 'immediate',
      type: '@runnerty-trigger-immediate',
      config: { id: 'immediate' },
      ...params
    }) as boolean;

  it('the params of the docs are valid', () => {
    assert.ok(valid({}));
    assert.ok(
      valid({ delay: '1s', times: 2, custom_values: { SOURCE: 'immediate' }, input_values: { row: 1 } }),
      JSON.stringify(validate.errors)
    );
    assert.ok(valid({ delay: 2000, times: 0, input_values: { row: 1 } }));
    // (the schema takes any input: a list is valid, and it is the input of one execution, see above)
    assert.ok(valid({ input_values: [{ row: 1 }, { row: 2 }] }));
    // (an expression is a text)
    assert.ok(
      valid({ delay: '@GV(DELAY)', times: '@GV(TIMES)', input_values: '@GV(ROWS)', custom_values: '@GV(VALUES)' })
    );
  });

  it('what is not a time, a number of times or values is refused', () => {
    assert.ok(!valid({ delay: {} }));
    assert.ok(!valid({ delay: true }));
    assert.ok(!valid({ times: -1 }));
    assert.ok(!valid({ times: 1.5 }));
    assert.ok(!valid({ times: [2] }));
    assert.ok(!valid({ custom_values: ['SOURCE'] }));
    assert.ok(!valid({ custom_values: 5 }));
  });
});
