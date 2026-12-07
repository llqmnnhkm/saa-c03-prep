// Self-check for the cloud sync merge: `node tools/test-sync.mjs`.
// The merge decides what survives when two devices disagree, so it must
// never lose newer data or resurrect data cleared by a reset.
import assert from 'node:assert/strict';
import { mergeProgress } from '../js/sync.js';

const empty = { answers: {}, cards: {}, exams: [], labs: {}, recent: {}, resetAt: 0 };

// 1. A fresh device takes everything from the cloud.
const cloud = {
  ...empty,
  answers: { q001: { seen: 2, correct: 1, last: false, at: 100, step: 0, due: 500 } },
  cards: { 'sqs:m0': { seen: 1, ok: 1, last: true, at: 90 } },
  exams: [{ id: 'e1', at: 80, correct: 40, total: 65 }],
  labs: { 'ec2-website': { best: 5, total: 7, at: 70 } },
  recent: { 1: '0' },
};
const fresh = mergeProgress(empty, cloud);
assert.deepEqual(fresh.answers, cloud.answers);
assert.deepEqual(fresh.cards, cloud.cards);
assert.deepEqual(fresh.exams, cloud.exams);
assert.deepEqual(fresh.labs, cloud.labs);
assert.deepEqual(fresh.recent, cloud.recent);

// 2. Per question, the newer answer wins and brings its review schedule.
const phone = { ...empty, answers: { q001: { seen: 3, correct: 2, last: true, at: 200, step: 1, due: 900 }, q002: { seen: 1, correct: 1, last: true, at: 150 } }, recent: { 1: '01', 2: '1' } };
const m = mergeProgress(phone, cloud);
assert.equal(m.answers.q001.at, 200);
assert.equal(m.answers.q001.step, 1);
assert.equal(m.answers.q001.due, 900);
assert.ok(m.answers.q002, 'local-only answer kept');
assert.deepEqual(m.recent, phone.recent, 'readiness history from the side that answered last');
assert.equal(mergeProgress(cloud, phone).answers.q001.at, 200, 'order of arguments does not matter for the winner');

// 3. Exams combine by id, newest first, capped at 30.
const manyExams = Array.from({ length: 35 }, (_, i) => ({ id: 'x' + i, at: 1000 + i }));
const ex = mergeProgress({ ...empty, exams: manyExams.slice(0, 20) }, { ...empty, exams: [...manyExams.slice(15), manyExams[3]] }).exams;
assert.equal(ex.length, 30);
assert.equal(ex[0].id, 'x34');
assert.equal(new Set(ex.map(e => e.id)).size, 30, 'no duplicates');

// 4. Labs keep the best score.
const labs = mergeProgress({ ...empty, labs: { a: { best: 3, total: 7, at: 300 } } }, { ...empty, labs: { a: { best: 6, total: 7, at: 100 } } }).labs;
assert.equal(labs.a.best, 6);
assert.equal(labs.a.at, 300);

// 5. A reset on one device clears older records from the other copy, but keeps newer ones.
const resetPhone = { ...empty, resetAt: 250, answers: { q009: { seen: 1, correct: 1, last: true, at: 260 } }, recent: { 3: '1' } };
const afterReset = mergeProgress(resetPhone, { ...cloud, answers: { ...cloud.answers, q005: { seen: 1, correct: 0, last: false, at: 270 } } });
assert.equal(afterReset.resetAt, 250);
assert.deepEqual(Object.keys(afterReset.answers).sort(), ['q005', 'q009'], 'pre-reset q001 dropped, post-reset answers kept');
assert.deepEqual(afterReset.cards, {});
assert.deepEqual(afterReset.exams, []);
assert.deepEqual(afterReset.labs, {});
// Same reset arriving at the other device (cloud has the reset, laptop still has old data).
const laptop = mergeProgress(cloud, { ...empty, resetAt: 250 });
assert.deepEqual(laptop.answers, {});
assert.deepEqual(laptop.recent, {}, 'no answers left means no readiness history');

// 6. Records without a timestamp survive when nothing was reset.
assert.ok(mergeProgress({ ...empty, answers: { q010: { seen: 1, correct: 1, last: true } } }, empty).answers.q010);

// 7. Merging is stable: merging the result with the cloud copy again changes nothing.
assert.deepEqual(mergeProgress(m, cloud), m);
assert.deepEqual(mergeProgress(afterReset, cloud), afterReset);

console.log('sync merge: all checks passed');
