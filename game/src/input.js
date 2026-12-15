// input.js — keyboard turns: arrows/WASD move and bump-attack, Space waits,
// B braces, G grabs or uses, L toggles the lantern, R restarts the run.

export function bindKeys(onAction) {
  const moves = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
    W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
    q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1],
  };
  window.addEventListener('keydown', (ev) => {
    if (ev.target && (ev.target.tagName === 'INPUT')) {
      if (ev.key === 'Enter') ev.target.blur();
      return;
    }
    const m = moves[ev.key];
    if (m) { ev.preventDefault(); onAction({ type: 'move', dx: m[0], dy: m[1] }); return; }
    if (ev.key === ' ' || ev.key === '.') { ev.preventDefault(); onAction({ type: 'wait' }); }
    else if (ev.key === 'b' || ev.key === 'B') onAction({ type: 'brace' });
    else if (ev.key === 'g' || ev.key === 'G') onAction({ type: 'grab' });
    else if (ev.key === 'l' || ev.key === 'L') onAction({ type: 'lantern' });
    else if (ev.key === 'r' || ev.key === 'R') onAction({ type: 'restart' });
  });
}
