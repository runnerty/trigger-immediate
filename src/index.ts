import util = require('util');
import ms = require('ms');
import { Trigger } from '@runnerty/module-core';
import type { TriggerParams } from '@runnerty/module-core';

const sleep = util.promisify(setTimeout);

interface ImmediateParams extends TriggerParams {
  /** How many times the chain is started (1 by default; 0 is none), and the time before each start ("5s"). */
  times?: number | string;
  delay?: number | string;
  /** The input and the custom values of the executions. */
  input_values?: unknown;
  custom_values?: Record<string, unknown>;
}

class triggerImmediate extends Trigger<ImmediateParams> {
  override async start(): Promise<void> {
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
    for (let i = 0; i < times; i++) {
      // Delay
      await sleep(ms(('' + this.params.delay) as ms.StringValue) || 0);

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
