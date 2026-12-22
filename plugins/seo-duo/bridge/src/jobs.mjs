import { randomUUID } from 'node:crypto';

/**
 * Keeps the Codex runs of the bridge in memory. A run can take minutes, longer than an MCP client waits for one
 * tool call, so a tool call starts a job and another tool call waits for its result. One job runs at a time.
 */
export class JobStore {
    /** @type {Map<string, { status: string, threadId?: string, report?: string, message?: string, done: Promise<void> }>} */
    #jobs = new Map();
    #maxJobs;

    constructor(maxJobs = 8) {
        this.#maxJobs = maxJobs;
    }

    /**
     * @param {() => Promise<{ threadId: string, report: string }>} work
     */
    start(work) {
        const running = [...this.#jobs].find(([, job]) => job.status === 'running');

        if (running) {
            return {
                status: 'busy',
                job_id: running[0],
                message: 'Codex is still working on this job. Wait for it with codex_result, then start the next one.',
            };
        }

        while (this.#jobs.size >= this.#maxJobs) {
            this.#jobs.delete(this.#jobs.keys().next().value);
        }

        const jobId = randomUUID();
        const job = { status: 'running' };
        job.done = Promise.resolve()
            .then(work)
            .then(
                ({ threadId, report }) => Object.assign(job, { status: 'completed', threadId, report }),
                (error) =>
                    Object.assign(job, {
                        status: 'failed',
                        message: error instanceof Error ? error.message : String(error),
                    }),
            )
            .then(() => {});
        this.#jobs.set(jobId, job);

        return { status: 'running', job_id: jobId };
    }

    /**
     * @param {string} jobId
     */
    result(jobId) {
        const job = this.#jobs.get(jobId);

        if (!job) {
            return { job_id: jobId, status: 'not_found' };
        }

        if (job.status === 'completed') {
            return { job_id: jobId, status: 'completed', thread_id: job.threadId, report: job.report };
        }

        if (job.status === 'failed') {
            return { job_id: jobId, status: 'failed', message: job.message };
        }

        return { job_id: jobId, status: 'running' };
    }

    /**
     * Waits until the job is done or the time is over, whichever comes first.
     *
     * @param {string} jobId
     * @param {number} seconds
     */
    async wait(jobId, seconds) {
        const job = this.#jobs.get(jobId);

        if (job) {
            let timer;
            await Promise.race([job.done, new Promise((resolve) => (timer = setTimeout(resolve, seconds * 1000)))]);
            clearTimeout(timer);
        }

        return this.result(jobId);
    }
}
