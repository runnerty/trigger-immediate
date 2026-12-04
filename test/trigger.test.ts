import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Runtime } from '@runnerty/module-core';
import TriggerImmediate = require('../src/index');

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

function build(params: Record<string, unknown>, runtime: Runtime = { plan: {} }) {
  const queued: unknown[][] = [];
  const chain = { id: 'CHAIN', values: () => ({}), error: () => {} };
  const trigger = new TriggerImmediate({
    chain,
    params: { id: 'immediate_default', config: {}, ...params },
    runtime,
    logger: { log: () => {} },
    queue: { queueChain: (...args: unknown[]) => queued.push(args) },
    // (it does not look at the calendars)
    checkCalendar: () => false
  });
  return { trigger, chain, queued };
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
});
