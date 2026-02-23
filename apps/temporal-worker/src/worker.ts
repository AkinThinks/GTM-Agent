import { NativeConnection, Worker } from '@temporalio/worker';
import { createLogger } from '@gtm/shared';
import * as activities from './activities/index.js';

const logger = createLogger('temporal-worker');

const TASK_QUEUE = 'gtm-agent';
const TEMPORAL_ADDRESS = process.env['TEMPORAL_ADDRESS'] ?? 'localhost:7233';
const TEMPORAL_NAMESPACE = process.env['TEMPORAL_NAMESPACE'] ?? 'default';

async function main(): Promise<void> {
  logger.info(
    { address: TEMPORAL_ADDRESS, namespace: TEMPORAL_NAMESPACE, taskQueue: TASK_QUEUE },
    'Starting Temporal worker',
  );

  const connection = await NativeConnection.connect({
    address: TEMPORAL_ADDRESS,
  });

  const worker = await Worker.create({
    connection,
    namespace: TEMPORAL_NAMESPACE,
    workflowsPath: new URL('./workflows/index.js', import.meta.url).pathname,
    activities,
    taskQueue: TASK_QUEUE,
  });

  logger.info('Temporal worker started, listening for tasks');

  // Will block until worker is shut down
  await worker.run();

  logger.info('Temporal worker shut down');
}

main().catch((err) => {
  logger.fatal({ err }, 'Failed to start Temporal worker');
  process.exit(1);
});
