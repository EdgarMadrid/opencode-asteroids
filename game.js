'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;
    this.name = null;      // solo estrellas fugaces
    this.color = '#fff';

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = this.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    if (this.name) {
      ctx.fillStyle = this.color;
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.name, this.x, this.y - this.radius - 6);
    }
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
// Skins de la nave: color, color de llama, color de escudo, silueta y cabina opcional [x, y, r]
const SKINS = [
  { name: 'Clásica', color: '#fff',    thrust: 'rgba(255, 130, 0, 0.85)',   shield: '#88ccff',
    shape: [[20, 0], [-12, -9], [-7, 0], [-12, 9]], cockpit: null },
  { name: 'Fósforo', color: '#39ff14', thrust: 'rgba(200, 255, 0, 0.85)',   shield: '#39ff14',
    shape: [[20, 0], [-12, -9], [-7, 0], [-12, 9]], cockpit: null },
  { name: 'Cian',    color: '#00e5ff', thrust: 'rgba(255, 0, 200, 0.85)',   shield: '#00e5ff',
    shape: [[20, 0], [-12, -9], [-7, 0], [-12, 9]], cockpit: null },
  { name: 'Delta',   color: '#ff3b3b', thrust: 'rgba(255, 200, 0, 0.85)',   shield: '#ff8080',
    shape: [[22, 0], [-14, -13], [-6, 0], [-14, 13]], cockpit: null },
  { name: 'Dorada',  color: '#ffd166', thrust: 'rgba(255, 255, 255, 0.85)', shield: '#ffd166',
    shape: [[20, 0], [-10, -11], [-6, 0], [-10, 11]], cockpit: [2, 0, 3.5] },
];

// Dibuja la silueta de una skin en coordenadas locales (el contexto ya está transformado)
function drawSkinShape(skin) {
  const pts = skin.shape;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.stroke();
  if (skin.cockpit) {
    const [cx, cy, cr] = skin.cockpit;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.stroke();
  }
}

class Ship {
  constructor() {
    this.boostTimer  = 0;
    this.shieldTimer = 0;
    this.rapidTimer  = 0;
    this.tripleTimer = 0;
    this.reset();
  }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.boostTimer    > 0) this.boostTimer    -= dt;
    if (this.shieldTimer   > 0) this.shieldTimer   -= dt;
    if (this.rapidTimer    > 0) this.rapidTimer    -= dt;
    if (this.tripleTimer   > 0) this.tripleTimer   -= dt;

    const ROT   = 3.5;   // rad/s
    const THRUST = 260;  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      const thrust = THRUST * (this.boostTimer > 0 ? SPEED_BOOST : 1);
      this.vx += Math.cos(this.angle) * thrust * dt;
      this.vy += Math.sin(this.angle) * thrust * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = this.rapidTimer > 0 ? 0.1 : 0.2;
    const NOSE = 21;
    const count = this.tripleTimer > 0 ? 3 : 1;
    const shots = [];
    for (let i = 0; i < count; i++) {
      const d = NOSE + i * TRIPLE_SPACING;
      shots.push(new Bullet(this.x + Math.cos(this.angle) * d, this.y + Math.sin(this.angle) * d, this.angle));
    }
    return shots;
  }

  drawShield() {
    if (this.dead || this.shieldTimer <= 0) return;
    ctx.save();
    ctx.strokeStyle = SKINS[skinIndex].shield;
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    const skin = SKINS[skinIndex];
    ctx.strokeStyle = skin.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    // Silueta de la skin activa
    drawSkinShape(skin);

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8,  4);
      ctx.strokeStyle = skin.thrust;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Power-up de velocidad ─────────────────────────────────────────────────────
const SPEED_BOOST    = 2;    // multiplicador de empuje
const BOOST_DURATION = 5;    // segundos
const POWERUP_CHANCE = 0.4;  // probabilidad por asteroide destruido, fija en todos los niveles
const POWERUP_TTL    = 8;    // segundos antes de desaparecer
const TRIPLE_DURATION = 5;   // segundos
const TRIPLE_SPACING  = 12;  // px entre balas del triple disparo

class PowerUp {
  constructor(x, y, kind = 'speed') {
    this.x      = x;
    this.y      = y;
    this.kind   = kind;
    this.radius = 10;
    this.ttl    = POWERUP_TTL;
    this.dead   = false;
  }

  update(dt) {
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = this.kind === 'triple' ? '#f0f' : '#0ff';
    ctx.lineWidth   = 1.5;
    ctx.strokeRect(-6, -6, 12, 12);
    ctx.restore();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerups;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let starTimer;  // segundos de juego hasta la próxima estrella fugaz
let skinIndex = 0;      // skin activa de la nave, persiste entre partidas
let skinNameTimer = 0;  // segundos restantes mostrando el nombre de la skin

function cycleSkin() {
  skinIndex = (skinIndex + 1) % SKINS.length;
  skinNameTimer = 2;
}

// ── Estrellas fugaces ─────────────────────────────────────────────────────────
const STAR_INTERVAL   = 30;    // segundos de juego entre estrellas fugaces, en todos los niveles
const STAR_SPEED_MIN  = 1.1;   // multiplicador de velocidad en nivel 1
const STAR_SPEED_MAX  = 2;     // multiplicador tope
const STAR_MAX_LEVEL  = 15;    // desde aquí se mantiene STAR_SPEED_MAX
const EFFECT_DURATION = 5;     // segundos (escudo, balas rápidas)
const STAR_BONUS      = 500;   // puntos de la recompensa "puntos"
const MAX_LIVES       = 5;

const STAR_NAMES = [
  { name: 'Apophis',  color: '#ff3b3b' },
  { name: 'Bennu',    color: '#ff4fd8' },
  { name: 'Ryugu',    color: '#39ff14' },
  { name: 'Eros',     color: '#ffe600' },
  { name: 'Itokawa',  color: '#b388ff' },
  { name: 'Vesta',    color: '#00ff9c' },
  { name: 'Ceres',    color: '#3d7bff' },
  { name: 'Gaspra',   color: '#ff9f1c' },
  { name: 'Ida',      color: '#00bfff' },
  { name: 'Didymos',  color: '#ff6ec7' },
  { name: 'Pallas',   color: '#c6ff00' },
  { name: 'Juno',     color: '#ff7043' },
  { name: 'Hygiea',   color: '#7c4dff' },
  { name: 'Eunomia',  color: '#ffd166' },
  { name: 'Metis',    color: '#4dffff' },
];

function starSpeedMult() {
  const t = (Math.min(level, STAR_MAX_LEVEL) - 1) / (STAR_MAX_LEVEL - 1);
  return STAR_SPEED_MIN + (STAR_SPEED_MAX - STAR_SPEED_MIN) * t;
}

function spawnStar() {
  const SAFE_DIST = 130;
  let x, y;
  do {
    x = rand(0, W);
    y = rand(0, H);
  } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
  const star = new Asteroid(x, y, 1);
  const info = STAR_NAMES[randInt(0, STAR_NAMES.length - 1)];
  star.name  = info.name;
  star.color = info.color;
  star.vx *= starSpeedMult();
  star.vy *= starSpeedMult();
  asteroids.push(star);
}

function starReward() {
  const r = randInt(0, 4);
  if (r === 0)      lives = Math.min(MAX_LIVES, lives + 1);
  else if (r === 1) score += STAR_BONUS;
  else if (r === 2) ship.boostTimer  = BOOST_DURATION;
  else if (r === 3) ship.shieldTimer = EFFECT_DURATION;
  else              ship.rapidTimer  = EFFECT_DURATION;
}

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerups  = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  spawnAsteroids(4);
  starTimer = STAR_INTERVAL;
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerups  = [];
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  ship.boostTimer  = 0;
  ship.shieldTimer = 0;
  ship.rapidTimer  = 0;
  ship.tripleTimer = 0;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (skinNameTimer > 0) skinNameTimer -= dt;
  if (pressed('KeyS')) cycleSkin();

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));

  // Estrella fugaz cada STAR_INTERVAL segundos de juego, en todos los niveles
  starTimer -= dt;
  if (starTimer <= 0) {
    spawnStar();
    starTimer += STAR_INTERVAL;
  }

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerups  = powerups.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += POINTS[a.size];
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        if (a.name) starReward();
        if (rand(0, 1) < POWERUP_CHANCE) powerups.push(new PowerUp(a.x, a.y, rand(0, 1) < 0.5 ? 'triple' : 'speed'));
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs asteroide
  if (ship.invincible <= 0) {
    for (const a of asteroids) {
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        if (ship.shieldTimer > 0) {
          // Escudo absorbe el golpe: se rompe y el asteroide se destruye sin puntos
          ship.shieldTimer = 0;
          a.dead = true;
          explode(a.x, a.y, a.size * 5);
          asteroids = asteroids.filter(x => !x.dead);
          break;
        }
        killShip();
        break;
      }
    }
  }

  // Recoger power-up de velocidad
  for (const p of powerups) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.kind === 'triple') ship.tripleTimer = TRIPLE_DURATION;
      else ship.boostTimer = BOOST_DURATION;
    }
  }
  powerups = powerups.filter(p => !p.dead);

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const LIFE_SCALE = 0.45;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(LIFE_SCALE, LIFE_SCALE);
  ctx.strokeStyle = SKINS[skinIndex].color;
  ctx.lineWidth   = 1.2 / LIFE_SCALE;
  ctx.lineJoin    = 'round';
  drawSkinShape(SKINS[skinIndex]);
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);
  let hudY = 46;
  if (ship.boostTimer > 0) {
    ctx.fillText(`VELOCIDAD ${ship.boostTimer.toFixed(1)}`, 14, hudY);
    hudY += 20;
  }
  if (ship.tripleTimer > 0)
    ctx.fillText(`TRIPLE ${ship.tripleTimer.toFixed(1)}`, 14, hudY);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  powerups.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.draw();
  ship.drawShield();

  drawHUD();

  if (skinNameTimer > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = SKINS[skinIndex].color;
    ctx.font = '13px monospace';
    ctx.fillText(`SKIN ${SKINS[skinIndex].name}`, W / 2, 50);
  }

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
