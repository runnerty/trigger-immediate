import util = require('util');
import ms = require('ms');
import { Trigger } from '@runnerty/module-core';
import type { TriggerParams } from '@runnerty/module-core';

const sleep = util.promisify(setTimeout);

interface ImmediateParams extends TriggerParams {
  /** How many times the chain is started (1 by default), and the time before each start ("5s"). */
  times?: number;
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

    // Times:
    const times = this.params.times || 1;
    for (let i = 0; i < times; i++) {
      // Delay
      await sleep(ms(('' + this.params.delay) as ms.StringValue) || 0);

      try {
        this.startChain(checkCalendar, inputValues, customValues);
      } catch (err) {
        this.logger.log('error', 'StartChain error (triggerImmediate):', err);
      }
    }
  }
}

// Runnerty loads the class that the module exports: module.exports = triggerImmediate.
export = triggerImmediate;
