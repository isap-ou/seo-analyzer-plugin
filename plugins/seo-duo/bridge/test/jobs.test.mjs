import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { JobStore } from '../src/jobs.mjs';

const deferred = () => {
    let resolve;
    let reject;
    const promise = new Promise((resolvePromise, rejectPromise) => {
        resolve = resolvePromise;
        reject = rejectPromise;
    });

    return { promise, resolve, reject };
};

describe('JobStore', () => {
    test('a job runs, then gives its result', async () => {
        const store = new JobStore();
        const work = deferred();

        const started = store.start(() => work.promise);
        assert.equal(started.status, 'running');
        assert.equal(store.result(started.job_id).status, 'running');

        work.resolve({ threadId: 't-1', report: 'done' });

        assert.deepEqual(await store.wait(started.job_id, 1), {
            job_id: started.job_id,
            status: 'completed',
            thread_id: 't-1',
            report: 'done',
        });
    });

    test('a failed job gives its message', async () => {
        const store = new JobStore();
        const started = store.start(() => Promise.reject(new Error('Codex did not finish')));

        assert.deepEqual(await store.wait(started.job_id, 1), {
            job_id: started.job_id,
            status: 'failed',
            message: 'Codex did not finish',
        });
    });

    test('a job that fails with a value that is not an Error still fails', async () => {
        const store = new JobStore();
        const started = store.start(() => Promise.reject('plain text'));

        assert.deepEqual(await store.wait(started.job_id, 1), {
            job_id: started.job_id,
            status: 'failed',
            message: 'plain text',
        });
    });

    test('only one job runs at a time, and busy names the running job', () => {
        const store = new JobStore();
        const running = store.start(() => deferred().promise);
        const second = store.start(() => deferred().promise);

        assert.equal(second.status, 'busy');
        assert.equal(second.job_id, running.job_id);
    });

    test('wait returns running when the job does not finish in time', async () => {
        const store = new JobStore();
        const started = store.start(() => deferred().promise);

        assert.equal((await store.wait(started.job_id, 0.05)).status, 'running');
    });

    test('an unknown job is not found', async () => {
        assert.equal((await new JobStore().wait('missing', 1)).status, 'not_found');
    });

    test('keeps only the newest finished jobs', async () => {
        const store = new JobStore(2);
        const first = store.start(() => Promise.resolve({ threadId: 'a', report: 'a' }));
        await store.wait(first.job_id, 1);
        const second = store.start(() => Promise.resolve({ threadId: 'b', report: 'b' }));
        await store.wait(second.job_id, 1);
        const third = store.start(() => Promise.resolve({ threadId: 'c', report: 'c' }));
        await store.wait(third.job_id, 1);

        assert.equal(store.result(first.job_id).status, 'not_found');
        assert.equal(store.result(third.job_id).status, 'completed');
    });
});
