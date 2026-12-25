// Uccelli a terra che volano via se il giocatore si avvicina e più tardi tornano (`fx` pigeons e crows, CLAUDE.md §8.3).
// Senza Phaser e senza DOM. Distanze in px, tempi in ms; cfg: FX in config/animations.config.js.
// Uccello: { home, x, y, state, left, vx, vy }. state: ground → scared → up → away → down → ground.
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const newBird = (x, y) => ({ home: { x, y }, x, y, state: 'ground', left: 0, vx: 0, vy: 0 });

function takeOff(b, player, cfg, rnd) {
  const dx = (Math.sign(b.x - player.x) || 1) * (0.4 + rnd() * 0.7), n = Math.hypot(dx, 1);      // via dal giocatore, sempre verso l'alto
  Object.assign(b, { state: 'up', vx: dx / n * cfg.speed, vy: -cfg.speed / n });
}

export function stepFlock(birds, dt, player, cfg, rnd = Math.random) {
  // Basta che se ne spaventi uno: partono tutti, prima i più vicini.
  if (birds.some(b => b.state === 'ground' && gap(b, player) < cfg.scare))
    for (const b of birds) if (b.state === 'ground') { b.state = 'scared'; b.left = Math.max(0, gap(b, player) - cfg.scare) * 1.5 + rnd() * 200; }

  for (const b of birds) {
    if (b.state === 'ground') continue;
    b.left -= dt;
    if (b.state === 'scared') { if (b.left <= 0) takeOff(b, player, cfg, rnd); continue; }
    if (b.state === 'away') {
      if (b.left > 0 || gap(b.home, player) < cfg.calm) continue;
      const side = (rnd() - 0.5) * cfg.far;
      Object.assign(b, { state: 'down', x: b.home.x + side, y: b.home.y - cfg.far });
      const d = gap(b, b.home) || 1;
      Object.assign(b, { vx: (b.home.x - b.x) / d * cfg.speed, vy: (b.home.y - b.y) / d * cfg.speed });
    }
    b.x += b.vx * dt / 1000;
    b.y += b.vy * dt / 1000;
    if (b.state === 'up' && b.home.y - b.y >= cfg.far) { b.state = 'away'; b.left = cfg.awayMs[0] + rnd() * (cfg.awayMs[1] - cfg.awayMs[0]); }
    if (b.state === 'down') {
      if (gap(b.home, player) < cfg.scare) takeOff(b, player, cfg, rnd);                          // ripensamento
      else if (b.y >= b.home.y) Object.assign(b, { ...b.home, state: 'ground' });
    }
  }
}
