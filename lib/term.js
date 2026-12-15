'use strict';
const validate = require('./validate');
function stateAt(snapshot, instant) {
  let latest = snapshot.start - 1;
  let selected = new Set([JSON.stringify([snapshot.initial.op, snapshot.initial.definition])]);
  for (const { effective, op, definition } of snapshot.events) {
    if (effective > instant || effective < latest) continue;
    if (effective > latest) {
      latest = effective;
      selected = new Set();
    }
    selected.add(JSON.stringify([op, definition]));
  }
  return selected.size === 1 ? [...selected][0] : '["conflict",null]';
}

function sameKey(first, second) {
  return ['issuer', 'scope', 'use', 'term'].every(field => first[field] === second[field]);
}

function covered(snapshot, instant) {
  return instant >= snapshot.start && instant <= snapshot.through;
}

function term({ root, query, flags, peers }) {
  if (!validate.snapshot(root) || !validate.termQuery(query)) return 'invalid';
  if (!flags.issuer_ok || !sameKey(root.key, query.key)) return 'out-of-scope';
  if (!flags.snapshot_ok || flags.generation == null || !covered(root, query.at)) return 'unknown';
  const state = stateAt(root, query.at);
  if (peers.some(p => validate.snapshot(p) && sameKey(p.key, root.key) && covered(p, query.at) &&
    stateAt(p, query.at) !== state)) return 'unknown';
  const [op, definition] = JSON.parse(state);
  if (op === 'withdraw') return 'withdrawn';
  if (op !== 'set') return op;
  if (definition !== query.candidate) return 'superseded';
  return flags.definition_ok ? 'current' : 'unknown';
}

module.exports={term};
