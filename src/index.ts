import ms = require('ms');
import { Trigger } from '@runnerty/module-core';
import type { Runtime, TriggerParams } from '@runnerty/module-core';

const sleep = (time: number): Promise<void> => new Promise(resolve => setTimeout(resolve, time));

/** The longest time of a timer of Node (about 24.8 days): one that is longer fires at once. */
const MAX_TIMER = 2 ** 31 - 1;

/** Waits any time, with as many timers as it needs (one after the other). */
async function wait(time: number): Promise<void> {
  while (time > 0) {
    const step = Math.min(time, MAX_TIMER);
    await sleep(step);
    time -= step;
  }
}

/**
 * The milliseconds of the delay: 0 without one (also an empty one, an expression that gives nothing, as with
 * `times`), undefined when it cannot be read.
 */
function delayOf(delay: unknown): number | undefined {
  if (delay === undefined || delay === null || delay === '') return 0;
  let value: unknown;
  try {
    value = ms(String(delay) as ms.StringValue);
  } catch {
    // (ms throws for an empty text)
  }
  if (typeof value !== 'number' || Number.isNaN(value)) return undefined;
  return Math.max(value, 0);
}

interface ImmediateParams extends TriggerParams {
  /** How many times the chain is started (1 by default; 0 is none), and the time before each start ("5s"). */
  times?: number | string;
  delay?: number | string;
  /** The input and the custom values of the executions. */
  input_values?: unknown;
  custom_values?: Record<string, unknown>;
}

/**
 * What Runnerty 4 adds to the runtime of a trigger whose plugin thread (pluginIsolation) was started again after its
 * quarantine, when its start had already run in the thread that ended.
 */
type RestartedRuntime = Runtime & { restarted?: boolean };

class triggerImmediate extends Trigger<ImmediateParams> {
  override async start(): Promise<void> {
    // Its start already ran (in a thread of the plugin that was quarantined, and started again): it started the
    // chain then, and it started it once more in each restart.
    if ((this.runtime as RestartedRuntime).restarted) {
      this.logger.log(
        'warn',
        `Trigger immediate of chain ${this.chain.id}: its plugin was started again after a quarantine. The chain ` +
          `is not started again (it was when Runnerty started; the starts of "times" that had not been made are ` +
          `not made).`
      );
      return;
    }
    // Start Chain:
    const checkCalendar = false;
    const inputValues = [this.params?.input_values];
    const customValues = this.params?.custom_values;

    // Wait Plan is ready:
    while (!this.runtime.plan) {
      await sleep(5);
    }

    // Times (1 without it; 0 is none):
    const given = this.params.times;
    const times = given === undefined || given === null || (given as unknown) === '' ? 1 : Number(given);
    if (!Number.isInteger(times) || times < 0) {
      this.logger.log(
        'error',
        `Trigger immediate of chain ${this.chain.id}: times "${given}" is not a number of times. The chain is not started.`
      );
      return;
    }
    // Delay (one that cannot be read is not "no delay": the chain would start when it must not)
    const delay = delayOf(this.params.delay);
    if (delay === undefined) {
      this.logger.log(
        'error',
        `Trigger immediate of chain ${this.chain.id}: delay "${this.params.delay}" is not a time ("5s", "2m", or ` +
          `milliseconds). The chain is not started.`
      );
      return;
    }
    for (let i = 0; i < times; i++) {
      await wait(delay);

      // (not awaited: the next start does not wait for this one. What it rejects with is logged here: a
      // try/catch around the call did not catch it, and it was an unhandled rejection)
      this.startChain(checkCalendar, inputValues, customValues).catch(err => {
        this.logger.log('error', `StartChain error (triggerImmediate) of chain ${this.chain.id}:`, err);
      });
    }
  }
}

// Runnerty loads the class that the module exports: module.exports = triggerImmediate.
export = triggerImmediate;
