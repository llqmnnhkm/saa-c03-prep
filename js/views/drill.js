// Drill: the bank in blocks of 10. Each block is asked in 5 rounds before
// moving on, so the same questions come round until they stick.
// Progress is kept per exam in state.drill[examId] on this device.
import { store, recordAnswer } from '../store.js';
import { icon } from '../icons.js';
import { pct, shuffle, plural } from '../util.js';
import { QUESTIONS, EXAM, qById } from '../../data/questions.js';
import { questionHTML, studyHTML, isCorrect, examSwitchHTML } from '../quiz.js';
import { confirmDialog } from '../ui.js';

export const SIZE = 10;
export const ROUNDS = 5;

const blockCount = () => Math.max(1, Math.ceil(QUESTIONS.length / SIZE));
const blockIds = b => QUESTIONS.slice(b * SIZE, (b + 1) * SIZE).map(q => q.id);

/** This exam's drill progress: { b: current block, blocks: { [b]: { r, pos, res, orders } } }. */
export function drillState() {
  const all = store.state.drill || (store.state.drill = {});
  const d = all[EXAM.id] || (all[EXAM.id] = { b: 0, blocks: {} });
  if (!(d.b >= 0 && d.b < blockCount())) d.b = 0;
  return d;
}

function newRound(blk, ids) {
  blk.orders = {};
  ids.forEach(id => { const q = qById(id); blk.orders[id] = shuffle(q.options.map((_, i) => i)); });
}

function block(d, b) {
  let blk = d.blocks[b];
  if (!blk) {
    blk = d.blocks[b] = { r: 1, pos: 0, res: {} };
    newRound(blk, blockIds(b));
  }
  return blk;
}

function status(d, b) {
  const blk = d.blocks[b];
  if (!blk) return { label: 'Not started', done: false };
  const ids = blockIds(b);
  if (blk.r === ROUNDS && blk.pos >= ids.length) {
    const last = ids.filter(id => blk.res[id]?.[ROUNDS - 1]?.ok).length;
    return { label: `Done · ${last}/${ids.length} right in round ${ROUNDS}`, done: true };
  }
  return { label: `Round ${blk.r} of ${ROUNDS}`, done: false };
}

/* ---------------------------------------------------------------- setup -- */

export function setup(ctx) {
  ctx.header({ title: 'Drill', large: 'Drill' });
  const d = drillState();
  const n = blockCount();
  const cur = status(d, d.b);

  const rows = Array.from({ length: n }, (_, b) => {
    const ids = blockIds(b);
    const first = QUESTIONS.findIndex(q => q.id === ids[0]) + 1;
    const st = status(d, b);
    return `<button type="button" class="row" data-block="${b}">
      <span class="row-main"><span class="row-title">Block ${b + 1}${b === d.b ? ' · current' : ''}</span>
      <span class="row-sub">Questions ${first} to ${first + ids.length - 1} · ${st.label}</span></span>
      ${st.done ? `<span class="badge ok">${icon('check', 14)}</span>` : ''}
      <span class="chev">${icon('chevron-right', 18)}</span>
    </button>`;
  }).join('');

  ctx.render(`<div class="wrap stack">
    ${examSwitchHTML()}
    <p class="lede">The bank in blocks of ${SIZE}. You answer the same ${SIZE} questions in ${ROUNDS} rounds, with the options reshuffled each round, then move to the next block. Every answer is checked and explained.</p>
    <section class="card resume">
      <div class="resume-main"><b>Block ${d.b + 1} of ${n}</b><span>${cur.label}</span></div>
      <div class="resume-actions"><button type="button" class="btn primary sm" data-act="go">${d.blocks[d.b] ? 'Continue' : 'Start'}</button></div>
    </section>
    <section>
      <h2 class="label">Blocks <span class="label-note">${n} for ${EXAM.code}</span></h2>
      <div class="list">${rows}</div>
    </section>
    <p class="small muted">Only round 1 counts towards your progress, readiness and review schedule. Drill progress is saved on this device.</p>
  </div>`);

  ctx.on('click', e => {
    const xb = e.target.closest('[data-exam]');
    if (xb) { if (xb.dataset.exam !== EXAM.id) { store.setExam(xb.dataset.exam); ctx.go('#/drill'); } return; }
    const bb = e.target.closest('[data-block]');
    if (bb) { d.b = +bb.dataset.block; store.save(); ctx.go('#/drill/run'); return; }
    if (e.target.closest('[data-act="go"]')) ctx.go('#/drill/run');
  });
}

/* ------------------------------------------------------------------ run -- */

export function run(ctx) {
  const d = drillState();
  const tmp = {};

  const draw = () => {
    const b = d.b;
    const blk = block(d, b);
    const ids = blockIds(b);
    store.save();
    if (blk.pos >= ids.length) return blk.r < ROUNDS ? roundDone(b, blk, ids) : blockSummary(b, blk, ids);
    question(b, blk, ids);
  };

  function question(b, blk, ids) {
    const q = qById(ids[blk.pos]);
    const rs = blk.res[q.id] || [];
    const cur = rs[blk.r - 1];
    const revealed = cur != null;
    const chosen = revealed ? cur.c : (tmp[q.id] || []);
    const need = q.answer.length;
    const right = ids.filter(id => blk.res[id]?.[blk.r - 1]?.ok).length;
    const done = ids.filter(id => blk.res[id]?.[blk.r - 1] != null).length;

    ctx.header({ title: `Block ${b + 1} · Round ${blk.r} of ${ROUNDS}`, back: { icon: 'x', label: 'Leave drill', fn: () => ctx.go('#/drill') } });
    ctx.render(`<div class="wrap">
      <div class="qprog">
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${ids.length}" aria-valuenow="${done}"><span style="width:${pct(done, ids.length)}%"></span></div>
        <span class="qprog-txt">${blk.pos + 1}/${ids.length} · ${right} right</span>
      </div>
      ${questionHTML(q, { order: blk.orders[q.id], chosen, revealed })}
      ${revealed ? studyHTML(q) : ''}
    </div>`);

    let label = 'Check answer';
    if (need > 1 && chosen.length !== need) label = `Select ${need}`;
    if (need === 1 && !chosen.length) label = 'Select an answer';
    const last = blk.pos + 1 >= ids.length;
    ctx.dock(revealed
      ? `<div class="dock-row">
          <button type="button" class="btn" data-act="prev" ${blk.pos === 0 ? 'disabled' : ''} aria-label="Previous question">${icon('chevron-left', 20)}</button>
          <button type="button" class="btn primary grow" data-act="next">${last ? 'Finish round' : 'Next question'} ${icon('chevron-right', 18)}</button>
        </div>`
      : `<div class="dock-row">
          <button type="button" class="btn" data-act="prev" ${blk.pos === 0 ? 'disabled' : ''} aria-label="Previous question">${icon('chevron-left', 20)}</button>
          <button type="button" class="btn primary grow" data-act="check" ${chosen.length === need ? '' : 'disabled'}>${label}</button>
        </div>`);

    ctx.on('click', e => {
      const opt = e.target.closest('[data-opt]');
      if (opt && !opt.disabled && !revealed) {
        const oi = +opt.dataset.opt;
        tmp[q.id] = need === 1 ? [oi] : (chosen.includes(oi) ? chosen.filter(x => x !== oi) : [...chosen, oi]);
        draw();
        return;
      }
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'check' && chosen.length === need) {
        const ok = isCorrect(q, chosen);
        const list = blk.res[q.id] || (blk.res[q.id] = Array(ROUNDS).fill(null));
        list[blk.r - 1] = { ok, c: chosen };
        delete tmp[q.id];
        if (blk.r === 1) recordAnswer(q.id, ok, false);
        draw();
        ctx.view.querySelector('.verdict')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else if (act === 'next') {
        blk.pos += 1; window.scrollTo(0, 0); draw();
      } else if (act === 'prev' && blk.pos > 0) {
        blk.pos -= 1; window.scrollTo(0, 0); draw();
      }
    });
  }

  function roundDone(b, blk, ids) {
    const right = ids.filter(id => blk.res[id]?.[blk.r - 1]?.ok).length;
    const p = pct(right, ids.length);
    ctx.header({ title: `Block ${b + 1} · Round ${blk.r} done`, back: { icon: 'x', label: 'Leave drill', fn: () => ctx.go('#/drill') } });
    ctx.render(`<div class="wrap stack">
      <section class="card score">
        <div class="score-top">
          <div><div class="score-num">${right}<span> / ${ids.length}</span></div><div class="score-pct">${p}% in round ${blk.r}</div></div>
          <span class="badge ${right === ids.length ? 'ok' : 'bad'}">Round ${blk.r} of ${ROUNDS}</span>
        </div>
        <div class="meter"><span class="${right === ids.length ? 'ok' : ''}" style="width:${p}%"></span></div>
        <p class="score-note">Round ${blk.r + 1} asks the same ${ids.length} questions again with the options in a new order.</p>
      </section>
      ${roundTable(blk, ids)}
    </div>`);
    ctx.dock(`<div class="dock-row">
      <button type="button" class="btn" data-act="restart">${icon('refresh', 18)}<span class="btn-label">Restart block</span></button>
      <button type="button" class="btn primary grow" data-act="round">Start round ${blk.r + 1}</button>
    </div>`);
    ctx.on('click', e => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'round') { blk.r += 1; blk.pos = 0; newRound(blk, ids); draw(); }
      if (act === 'restart') restart(b);
    });
  }

  function blockSummary(b, blk, ids) {
    const last = b >= blockCount() - 1;
    const weak = ids.filter(id => (blk.res[id] || []).some(x => x && !x.ok));
    ctx.header({ title: `Block ${b + 1} complete`, back: { icon: 'x', label: 'Close', fn: () => ctx.go('#/drill') } });
    ctx.render(`<div class="wrap stack">
      <section class="card stack-sm">
        <h3>${icon('check', 20)} All ${ROUNDS} rounds done</h3>
        <p class="small muted">${weak.length ? `${plural(weak.length, 'question')} went wrong in at least one round. Those are the ones to look at again.` : 'Every question was right in every round.'}</p>
      </section>
      ${roundTable(blk, ids)}
    </div>`);
    ctx.dock(`<div class="dock-row">
      <button type="button" class="btn" data-act="restart">${icon('refresh', 18)}<span class="btn-label">Restart block</span></button>
      ${last ? `<a class="btn primary grow" href="#/drill">Done</a>` : `<button type="button" class="btn primary grow" data-act="nextblock">Next block ${icon('chevron-right', 18)}</button>`}
    </div>`);
    ctx.on('click', e => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'nextblock') { d.b = b + 1; window.scrollTo(0, 0); draw(); }
      if (act === 'restart') restart(b);
    });
  }

  function roundTable(blk, ids) {
    return `<section>
      <h2 class="label">Each question by round</h2>
      <div class="list">${ids.map((id, k) => {
        const rs = blk.res[id] || [];
        const marks = Array.from({ length: ROUNDS }, (_, i) => {
          const x = rs[i];
          if (!x) return `<span class="drill-mark">${icon('minus', 14)}</span>`;
          return `<span class="drill-mark ${x.ok ? 'ok' : 'bad'}" aria-label="Round ${i + 1} ${x.ok ? 'right' : 'wrong'}">${icon(x.ok ? 'check' : 'x', 14)}</span>`;
        }).join('');
        return `<div class="row static"><span class="row-main"><span class="row-title">Question ${k + 1}</span></span><span class="drill-marks">${marks}</span></div>`;
      }).join('')}</div>
    </section>`;
  }

  async function restart(b) {
    const ok = await confirmDialog({ title: 'Restart this block?', body: 'It starts again from round 1. Your overall progress is kept.', confirm: 'Restart' });
    if (!ok) return;
    delete d.blocks[b];
    window.scrollTo(0, 0);
    draw();
  }

  draw();
}
