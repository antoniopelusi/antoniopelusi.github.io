(() => {
  "use strict";

  const DEFAULT = "null";

  const seasonOf = (date) => {
    const day = (date.getMonth() + 1) * 100 + date.getDate();
    if (!day) return null;
    if (day < 321 || day >= 1221) return "winter";
    if (day < 621) return "spring";
    return day < 923 ? "summer" : "autumn";
  };

  const TAU = Math.PI * 2;

  const disc = (c, x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };

  const lines = (c, color, width, segments) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.beginPath();
    for (const [x1, y1, x2, y2] of segments) {
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
    }
    c.stroke();
  };

  const flake = (color) => (c, s) => {
    const soft = c.createRadialGradient(0, 0, 0, 0, 0, s);
    soft.addColorStop(0, color);
    soft.addColorStop(0.6, color);
    soft.addColorStop(1, `${color}00`);
    disc(c, 0, 0, s, soft);
  };

  const OVAL = {
    outline: (c, s) => {
      c.moveTo(0, -1.4 * s);
      c.bezierCurveTo(0.95 * s, -0.75 * s, 1.05 * s, 0.45 * s, 0, 0.9 * s);
      c.bezierCurveTo(-1.05 * s, 0.45 * s, -0.95 * s, -0.75 * s, 0, -1.4 * s);
    },
    veins: [
      [0, 0.9, 0, -1.05],
      [0, 0.3, 0.5, -0.15],
      [0, 0.3, -0.5, -0.15],
      [0, -0.3, 0.35, -0.65],
      [0, -0.3, -0.35, -0.65],
    ],
  };

  const MAPLE_SIDE = [[0.3, -0.65], [0.9, -0.9], [0.75, -0.25], [1.35, -0.05], [0.65, 0.3], [0.75, 0.85]];
  const MAPLE = {
    outline: (c, s) => {
      c.moveTo(0, -1.45 * s);
      for (const [x, y] of MAPLE_SIDE) c.lineTo(x * s, y * s);
      c.lineTo(0, 0.6 * s);
      for (const [x, y] of [...MAPLE_SIDE].reverse()) c.lineTo(-x * s, y * s);
    },
    veins: [
      [0, 0.6, 0, -1.1],
      [0, 0.25, 0.65, -0.65],
      [0, 0.25, -0.65, -0.65],
      [0, 0.35, 0.95, 0],
      [0, 0.35, -0.95, 0],
    ],
  };

  const leaf = ({ outline, veins }, color) => (c, s) => {
    lines(c, color, 0.16 * s, [[0, 0.5 * s, 0, 1.5 * s]]);
    c.beginPath();
    outline(c, s);
    c.fillStyle = color;
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = "rgba(0, 0, 0, 0.14)";
    c.fillRect(0, -2 * s, 2 * s, 4 * s);
    c.restore();
    lines(c, "rgba(255, 255, 255, 0.2)", 0.09 * s, veins.map((vein) => vein.map((n) => n * s)));
  };

  const flower = (color) => (c, s) => {
    for (let i = 0; i < 5; i++) {
      c.save();
      c.rotate((i * TAU) / 5);
      c.beginPath();
      c.ellipse(0, -0.65 * s, 0.45 * s, 0.65 * s, 0, 0, TAU);
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = "rgba(17, 24, 40, 0.2)";
      c.lineWidth = 0.6;
      c.stroke();
      c.restore();
    }
    disc(c, 0, 0, 0.32 * s, "#c2a46b");
  };

  const HAIR = "rgba(226, 232, 240, 0.8)";
  const KERNEL = "#b6a387";

  const hair = (c, x1, y1, x2, y2) => {
    lines(c, HAIR, 0.6, [[x1, y1, x2, y2]]);
    disc(c, x2, y2, 0.7, HAIR);
  };

  const puff = (c, s) => {
    for (let i = 0; i < 16; i++) {
      const angle = (i * TAU) / 16;
      const reach = s * (i % 2 ? 1.25 : 0.85);
      hair(c, 0, 0, reach * Math.cos(angle), reach * Math.sin(angle));
    }
    disc(c, 0, 0, 0.22 * s, KERNEL);
  };

  const seed = (c, s) => {
    for (let i = -4; i <= 4; i++) {
      const angle = i * 0.32 - Math.PI / 2;
      hair(c, 0, -0.25 * s, 1.1 * s * Math.cos(angle), (1.1 * Math.sin(angle) - 0.25) * s);
    }
    lines(c, HAIR, 0.6, [[0, -0.25 * s, 0, 1.05 * s]]);
    c.beginPath();
    c.ellipse(0, 1.15 * s, 0.15 * s, 0.32 * s, 0, 0, TAU);
    c.fillStyle = KERNEL;
    c.fill();
  };

  const leaves = (colors) => colors.flatMap((color) => [leaf(OVAL, color), leaf(MAPLE, color)]);

  const SEASONS = {
    winter: { size: 2.8, every: 15000, most: 80, base: "#d4dde9", painters: ["#f8fafc", "#e2e8f0", "#cbd5e1"].map(flake) },
    spring: {
      size: 5.5,
      every: 38000,
      most: 50,
      base: "#6d7b66",
      painters: [...["#ecdfdd", "#dca6b6", "#e0d5a3", "#bab2dc"].map(flower), puff, puff, seed, seed],
    },
    summer: { size: 5.5, every: 38000, most: 50, base: "#435941", painters: leaves(["#a6b98b", "#7c9869", "#5b7954"]) },
    autumn: { size: 5.5, every: 38000, most: 50, base: "#563b2b", painters: leaves(["#c5834e", "#a5643c", "#825539"]) },
  };

  const GRAVITY = 1400;
  const BREAK_SOFT = 750;
  const BREAK_HARD = 420;
  const CELL = 4;
  const MIN_PILE = 6;
  const MAX_PILE = 17;
  const REPOSE = 3;
  const LIFT = 0.6;
  const MIN_R = 8;
  const MAX_R = 24;
  const PACK = 0.9;
  const MAX_VOLUME = (MAX_R / PACK) ** 2;
  const CARRY_SPEED = 250;
  const PLACE_SPEED = 250;
  const SHOVE_SPEED = 650;
  const GOLDEN = 2.39996;
  const RISE = 0.45;
  const CONTROLS = "h1";

  const start = (season, gone) => {
    const listening = new AbortController();
    const on = (type, handler, options) =>
      addEventListener(type, handler, { ...options, signal: listening.signal });

    const DPR = Math.min(devicePixelRatio || 1, 2);
    const SHARP = 1.2;

    const buffer = (width, height) => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(width * DPR);
      canvas.height = Math.ceil(height * DPR);
      const c = canvas.getContext("2d");
      c.scale(DPR, DPR);
      return c;
    };

    const sprites = season.painters.map((paint) => {
      const box = Math.ceil(3.4 * SHARP * season.size);
      const c = buffer(box, box);
      c.translate(box / 2, box / 2);
      paint(c, SHARP * season.size);
      return { image: c.canvas, box };
    });

    const shade = buffer(64, 64);
    const light = shade.createRadialGradient(22, 22, 2, 32, 32, 32);
    light.addColorStop(0, "rgba(255, 255, 255, 0.35)");
    light.addColorStop(0.55, "rgba(255, 255, 255, 0)");
    light.addColorStop(1, "rgba(17, 24, 40, 0.4)");
    disc(shade, 32, 32, 32, light);

    const GROUND = MAX_PILE + 24;

    const layer = (style) => {
      const canvas = document.createElement("canvas");
      canvas.dataset.seasons = "";
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = `position:fixed;left:0;width:100%;pointer-events:none;${style}`;
      document.body.append(canvas);
      return canvas.getContext("2d");
    };

    const sky = layer("top:0;height:100%;z-index:-1");
    const ground = layer(`bottom:0;height:${GROUND}px;z-index:30;transform:translateY(${GROUND}px)`);
    const play = layer("top:0;height:100%;z-index:31");

    const random = (min, max) => min + Math.random() * (max - min);
    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    let width = 0;
    let height = 0;
    let running = true;
    let level = 0;
    let dropped = [];
    let columns = [];
    let pile = [];
    let air = [];
    let balls = [];
    let held = null;
    const hand = { x: 0, y: 0, vx: 0, vy: 0, skip: new Set() };
    let stale = true;
    let added = 0;
    let drawn = false;

    const particle = (props) => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      s: season.size * random(0.7, 1.15),
      k: Math.floor(Math.random() * sprites.length),
      age: 10,
      phase: random(0, TAU),
      beat: random(1.2, 3),
      angle: random(0, TAU),
      spin: random(-0.8, 0.8),
      burst: false,
      ...props,
    });

    const stamp = (c, { k, s }, x, y, angle, flat) => {
      const { image, box } = sprites[k];
      const size = (box * s) / (SHARP * season.size);
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(1, flat);
      c.drawImage(image, -size / 2, -size / 2, size, size);
      c.restore();
    };

    const column = (x) => clamp(Math.floor(x / CELL), 0, columns.length - 1);
    const surface = (x) => height - columns[column(x)];
    const lie = (grain) => stamp(ground, grain, grain.x, GROUND - grain.h, grain.angle, 0.65);

    const thicken = (grain, sign) => {
      for (let i = column(grain.x - grain.s); i <= column(grain.x + grain.s); i++) {
        columns[i] = Math.max(0, columns[i] + sign * LIFT * grain.s);
      }
    };

    const settle = ({ x, s, k, angle }) => {
      let i = column(x);
      for (let n = 0; n < 16; n++) {
        const left = columns[i - 1] ?? Infinity;
        const right = columns[i + 1] ?? Infinity;
        if (columns[i] - Math.min(left, right) <= REPOSE) break;
        i += left < right ? -1 : 1;
      }
      const grain = { x: (i + Math.random()) * CELL, h: columns[i] + 0.2 * s, s, k, angle };
      const under = columns.slice(column(grain.x - s), column(grain.x + s) + 1);
      if (Math.max(...under) >= MAX_PILE) return;
      pile.push(grain);
      thicken(grain, 1);
      if (++added > 40) stale = true;
      else lie(grain);
    };

    const cover = (from, to) => {
      const depth = () => {
        const part = columns.slice(column(from), column(to) + 1);
        return part.reduce((sum, value) => sum + value, 0) / part.length;
      };
      const lower = (a, b) => (columns[column(a)] <= columns[column(b)] ? a : b);
      for (let n = 0; n < 6000 && depth() < MIN_PILE; n++) {
        const x = [1, 2, 3, 4].map(() => random(from, to)).reduce(lower);
        settle(particle({ x }));
      }
    };

    const wind = (y, t) =>
      16 * Math.sin(0.11 * t) + 10 * Math.sin(0.29 * t + 2) + 8 * Math.sin(0.012 * y - 0.7 * t);

    const drift = (p, dt, t) => {
      const tau = (22 * Math.sqrt(p.s)) / GRAVITY + 0.5 * Math.exp(-3.5 * p.age);
      const side = wind(p.y, t) + 5 * p.s * Math.sin(p.phase);
      const fall = GRAVITY * tau * (1 + 0.25 * Math.sin(2 * p.phase));
      const keep = Math.exp(-dt / tau);
      p.vx = side + (p.vx - side) * keep;
      p.vy = fall + (p.vy - fall) * keep;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.age += dt;
      p.phase += p.beat * dt;
      if (Math.abs(p.spin) > 1) p.spin *= Math.exp(-2 * dt);
      p.angle += p.spin * dt;
    };

    const wanted = () => Math.min(season.most, Math.round((width * height) / season.every));

    const stepAir = (dt, t) => {
      let falling = 0;
      air = air.filter((p) => {
        drift(p, dt, t);
        if (p.burst) {
          if (p.x < 0 || p.x > width) p.vx *= -0.3;
          if (p.y < 0) p.vy = 0.3 * Math.abs(p.vy);
          p.x = clamp(p.x, 0, width);
          p.y = Math.max(p.y, 0);
        } else if (p.x < -20 || p.x > width + 20) {
          p.x += p.x < 0 ? width + 40 : -width - 40;
        }
        if (!running) return p.y < height + 2 * p.s;
        if (p.vy > 0 && p.y >= surface(p.x)) {
          settle(p);
          return false;
        }
        if (!p.burst) falling++;
        return true;
      });
      if (!running) return;
      for (; falling < wanted(); falling++) {
        air.push(particle({ x: random(0, width), y: random(-60, -10) }));
      }
    };

    const pour = () => {
      for (let n = air.filter((p) => !p.burst).length; n < wanted(); n++) {
        air.push(particle({ x: random(0, width), y: random(-height, -10) }));
      }
    };

    const newBall = (x, y) => ({
      x,
      y,
      vx: 0,
      vy: 0,
      r: MIN_R,
      angle: 0,
      spin: 0,
      grains: [],
      volume: 0,
      skin: null,
      box: 0,
      on: null,
      dx: 0,
      dy: 0,
      still: 0,
      shoved: 0,
      asleep: false,
      broken: false,
    });

    const paintBall = (ball) => {
      ball.r = clamp(PACK * Math.sqrt(ball.volume), MIN_R, MAX_R);
      ball.box = Math.ceil(2 * ball.r + 3 * season.size);
      const c = buffer(ball.box, ball.box);
      c.translate(ball.box / 2, ball.box / 2);
      disc(c, 0, 0, ball.r, season.base);
      const count = Math.ceil(1.6 * (ball.r / season.size) ** 2);
      for (let i = 0; i < count; i++) {
        const angle = i * GOLDEN;
        const d = Math.sqrt((i + 0.5) / count) * (ball.r - season.size / 2);
        stamp(c, ball.grains[i % ball.grains.length], d * Math.cos(angle), d * Math.sin(angle), angle, 1);
      }
      ball.skin = c.canvas;
    };

    const wake = (x, reach) => {
      for (const ball of balls) if (Math.abs(ball.x - x) < ball.r + reach) ball.asleep = false;
    };

    const gather = (ball, x, reach, amount) => {
      const goal = Math.min(ball.volume + amount, MAX_VOLUME);
      const before = ball.volume;
      for (let i = pile.length - 1; i >= 0 && ball.volume < goal; i--) {
        if (Math.abs(pile[i].x - x) > reach) continue;
        const [grain] = pile.splice(i, 1);
        thicken(grain, -1);
        ball.grains.push(grain);
        ball.volume += grain.s ** 2;
      }
      if (ball.volume === before) return;
      stale = true;
      wake(x, reach);
      paintBall(ball);
    };

    const shatter = (ball, nx, ny) => {
      ball.broken = true;
      const blow = Math.abs(ball.vx * nx + ball.vy * ny);
      ball.grains.forEach(({ s, k }, i) => {
        const angle = i * GOLDEN;
        const d = Math.sqrt((i + 0.5) / ball.grains.length) * ball.r;
        const out = random(40, 240);
        air.push(
          particle({
            s,
            k,
            burst: true,
            age: 0,
            spin: random(-9, 9),
            x: ball.x + d * Math.cos(angle),
            y: ball.y + d * Math.sin(angle),
            vx: out * Math.cos(angle) + 0.2 * ball.vx + 0.25 * blow * nx,
            vy: out * Math.sin(angle) + 0.2 * ball.vy + 0.25 * blow * ny - 80,
          }),
        );
      });
    };

    const collide = (ball, nx, ny, limit) => {
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn >= 0) return;
      const tx = ball.vx - vn * nx;
      const ty = ball.vy - vn * ny;
      const hard = vn < -90;
      if (hard && -vn + 0.3 * Math.hypot(tx, ty) > limit) {
        shatter(ball, nx, ny);
        return;
      }
      const grip = hard ? 0.7 : 1;
      const bounce = hard ? 0.18 : 0;
      ball.vx = grip * tx - bounce * vn * nx;
      ball.vy = grip * ty - bounce * vn * ny;
    };

    const hitPile = (ball, dt) => {
      let depth = 0;
      let offset = 0;
      for (let i = column(ball.x - ball.r); i <= column(ball.x + ball.r); i++) {
        const dx = ball.x - clamp(ball.x, i * CELL, (i + 1) * CELL);
        const sink = ball.y + Math.sqrt(Math.max(0, ball.r ** 2 - dx ** 2)) - (height - columns[i]);
        if (sink > depth) {
          depth = sink;
          offset = dx;
        }
      }
      if (!depth) {
        ball.still = 0;
        return;
      }
      const nx = offset / ball.r;
      ball.y -= Math.min(depth, 1 + Math.abs(ball.vy) * dt);
      collide(ball, nx, -Math.sqrt(Math.max(0, 1 - nx * nx)), BREAK_SOFT);
      if (ball.broken) return;
      ball.vx *= Math.exp(-1.6 * dt);
      if (Math.abs(nx) < 0.4 && Math.hypot(ball.vx, ball.vy) < 30) ball.vx = ball.vy = 0;
      ball.spin = ball.vx / ball.r;
      ball.still = Math.hypot(ball.vx, ball.vy) < 14 ? ball.still + dt : 0;
      if (ball.still > 0.25) ball.asleep = true;
    };

    const carries = (ball) => balls.some((other) => other.on === ball);

    const stick = (ball, base) => {
      const reach = 0.88 * (ball.r + base.r);
      ball.on = base;
      ball.dx = clamp(ball.x - base.x, -0.3 * base.r, 0.3 * base.r);
      ball.dy = -Math.sqrt(reach ** 2 - ball.dx ** 2);
      ball.x = base.x + ball.dx;
      ball.y = base.y + ball.dy;
      ball.vx = ball.vy = ball.spin = ball.angle = 0;
    };

    const hitBall = (ball, other) => {
      if (other === ball || other.broken || other.on === ball) return;
      const gap = Math.hypot(ball.x - other.x, ball.y - other.y) || 1;
      const overlap = ball.r + other.r - gap;
      if (overlap <= 0) return;
      const nx = (ball.x - other.x) / gap;
      const ny = (ball.y - other.y) / gap;
      const closing = (ball.vx - other.vx) * nx + (ball.vy - other.vy) * ny;
      if (closing < -BREAK_SOFT) {
        shatter(ball, nx, ny);
        shatter(other, -nx, -ny);
        return;
      }
      const steady = other.on || other.asleep || other.still > 0;
      const landing = !ball.shoved && Math.abs(ball.vx - other.vx) < 150;
      if (ny < -0.6 && landing && steady && !carries(other)) {
        stick(ball, other);
        return;
      }
      if (closing < -120 || (ball.shoved && ny > -0.6)) {
        other.asleep = false;
        other.on = null;
        other.shoved = Math.max(other.shoved, ball.shoved);
      }
      const fixed = other.asleep || other.on;
      const share = fixed ? 1 : other.r ** 2 / (ball.r ** 2 + other.r ** 2);
      const push = closing < 0 ? -1.15 * closing : 0;
      ball.x += nx * overlap * share;
      ball.y += ny * overlap * share;
      ball.vx += nx * push * share;
      ball.vy += ny * push * share;
      if (fixed) return;
      other.x -= nx * overlap * (1 - share);
      other.y -= ny * overlap * (1 - share);
      other.vx -= nx * push * (1 - share);
      other.vy -= ny * push * (1 - share);
    };

    const stepBall = (ball, dt) => {
      const drag = Math.exp(-0.35 * dt);
      ball.vx *= drag;
      ball.vy = (ball.vy + GRAVITY * dt) * drag;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.angle += ball.spin * dt;

      if (ball.x < ball.r) {
        ball.x = ball.r;
        collide(ball, 1, 0, BREAK_HARD);
      } else if (ball.x > width - ball.r) {
        ball.x = width - ball.r;
        collide(ball, -1, 0, BREAK_HARD);
      }
      if (!ball.broken && ball.y < ball.r) {
        ball.y = ball.r;
        collide(ball, 0, 1, BREAK_HARD);
      }
      if (!ball.broken) hitPile(ball, dt);
      for (const other of balls) {
        if (ball.broken || ball.on) break;
        hitBall(ball, other);
      }
    };

    const stepBalls = (dt) => {
      for (const ball of balls) {
        ball.shoved = Math.max(0, ball.shoved - dt);
        if (ball.on) {
          const base = ball.on;
          if (balls.includes(base) && !base.broken && Math.hypot(base.vx, base.vy) < CARRY_SPEED) {
            ball.x = base.x + ball.dx;
            ball.y = base.y + ball.dy;
            continue;
          }
          ball.on = null;
          ball.asleep = false;
          ball.still = 0;
        }
        if (ball.asleep || ball.broken) continue;
        const steps = Math.max(1, Math.ceil((Math.hypot(ball.vx, ball.vy) * dt) / MIN_R));
        for (let i = 0; i < steps && !ball.broken && !ball.on; i++) stepBall(ball, dt / steps);
      }
      balls = balls.filter((ball) => !ball.broken);
    };

    const shove = (ball, x, y, gentle) => {
      const gap = Math.hypot(ball.x - x, ball.y - y) || 1;
      const overlap = held.r + ball.r - gap;
      if (overlap <= 0) {
        hand.skip.delete(ball);
        return;
      }
      const nx = (ball.x - x) / gap;
      const ny = (ball.y - y) / gap;
      if (hand.skip.has(ball) || (gentle && ny > 0.6)) return;
      Object.assign(ball, { on: null, asleep: false, still: 0, shoved: 0.15 });
      const out = Math.min(overlap, MIN_R);
      ball.x += nx * out;
      ball.y += ny * out;
      const closing = (hand.vx - ball.vx) * nx + (hand.vy - ball.vy) * ny;
      if (closing <= 0) return;
      ball.vx += 1.15 * closing * nx;
      ball.vy += 1.15 * closing * ny;
      const limit = Math.min(1, SHOVE_SPEED / Math.hypot(ball.vx, ball.vy));
      ball.vx *= limit;
      ball.vy *= limit;
      ball.spin = ball.vx / ball.r;
    };

    const plow = () => {
      for (let i = pile.length - 1; i >= 0; i--) {
        const grain = pile[i];
        const y = height - grain.h;
        if (Math.hypot(grain.x - held.x, y - held.y) > held.r) continue;
        pile.splice(i, 1);
        thicken(grain, -1);
        stale = true;
        air.push(
          particle({
            s: grain.s,
            k: grain.k,
            burst: true,
            age: 0,
            spin: random(-9, 9),
            x: grain.x,
            y,
            vx: (Math.sign(grain.x - held.x) || 1) * random(60, 160) + 0.3 * hand.vx,
            vy: -random(120, 260),
          }),
        );
      }
    };

    const stepHand = (dt) => {
      if (!held || !dt) return;
      const dx = held.x - hand.x;
      const dy = held.y - hand.y;
      hand.vx = (hand.vx + dx / dt) / 2;
      hand.vy = (hand.vy + dy / dt) / 2;
      const speed = Math.hypot(hand.vx, hand.vy);
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / MIN_R));
      for (let i = 1; i <= steps; i++) {
        const x = hand.x + (dx * i) / steps;
        const y = hand.y + (dy * i) / steps;
        for (const ball of balls) shove(ball, x, y, speed < PLACE_SPEED);
      }
      hand.x = held.x;
      hand.y = held.y;
      if (speed > 60 && held.volume >= MAX_VOLUME) plow();
    };

    const AIR_ALPHA = 0.2;

    const inFront = (p) => p.burst && p.age < 1;

    const tumble = (c, p) => {
      const flat = 0.35 + 0.65 * Math.abs(Math.cos(p.phase));
      stamp(c, p, p.x, p.y, p.angle + 0.6 * Math.sin(p.phase), flat);
    };

    const paintSky = () => {
      sky.clearRect(0, 0, width, height);
      sky.globalAlpha = AIR_ALPHA;
      for (const p of air) if (!inFront(p)) tumble(sky, p);
    };

    const paintGround = () => {
      ground.clearRect(0, 0, width, GROUND);
      ground.fillStyle = season.base;
      ground.beginPath();
      ground.moveTo(0, GROUND);
      columns.forEach((value, i) => {
        const next = columns[i + 1] ?? value;
        const end = GROUND - 0.35 * (value + next);
        ground.quadraticCurveTo((i + 0.5) * CELL, GROUND - 0.7 * value, (i + 1) * CELL, end);
      });
      ground.lineTo(width, GROUND);
      ground.fill();
      pile.forEach(lie);
      stale = false;
      added = 0;
    };

    const drawBall = ({ x, y, r, angle, skin, box }) => {
      play.save();
      play.translate(x, y);
      play.rotate(angle);
      play.drawImage(skin, -box / 2, -box / 2, box, box);
      play.restore();
      play.drawImage(shade.canvas, x - r, y - r, 2 * r, 2 * r);
    };

    const pebble = (x, y) => {
      disc(play, x, y, 2.4, "#e2e8f0");
      disc(play, x, y, 1.5, "#111828");
    };

    const dress = (head) => {
      const body = head.on;
      if (!body?.on || body.on.on || carries(head)) return;
      for (const side of [-1, 1]) {
        const tip = body.x + side * (body.r + 12);
        lines(play, "#8d7157", 1.6, [
          [body.x + side * 0.75 * body.r, body.y, tip, body.y - 9],
          [tip - 5 * side, body.y - 6, tip - 4 * side, body.y - 13],
        ]);
      }
      const { x, y, r } = head;
      pebble(x - 0.35 * r, y - 0.2 * r);
      pebble(x + 0.35 * r, y - 0.2 * r);
      play.fillStyle = "#c68a57";
      play.beginPath();
      play.moveTo(x, y);
      play.lineTo(x + 1.1 * r, y + 0.2 * r);
      play.lineTo(x, y + 0.3 * r);
      play.fill();
      for (const at of [-0.3, 0.15, 0.6]) pebble(body.x, body.y + at * body.r);
    };

    const paintPlay = () => {
      const debris = air.filter(inFront);
      const all = [...balls, ...dropped];
      if (held) all.push(held);
      if (!drawn && !all.length && !debris.length) return;
      play.clearRect(0, 0, width, height);
      all.forEach(drawBall);
      [...balls, ...dropped].forEach(dress);
      for (const p of debris) {
        play.globalAlpha = 1 - (1 - AIR_ALPHA) * p.age;
        tumble(play, p);
      }
      play.globalAlpha = 1;
      drawn = all.length + debris.length > 0;
    };

    const ballAt = (x, y) => [...balls].reverse().find((b) => Math.hypot(b.x - x, b.y - y) <= b.r + 6);
    const pileAt = (x, y) => columns[column(x)] > 1 && y >= surface(x) - 14;
    const ready = () => running && level === 1;

    let trail = [];
    let grabbed = false;
    const carry = ({ clientX: x, clientY: y, timeStamp: t }) => {
      held.x = clamp(x, held.r, width - held.r);
      held.y = clamp(y, held.r, height);
      trail = [...trail.filter((point) => t - point.t < 90), { x, y, t }];
    };

    const letGo = (vx = 0, vy = 0) => {
      balls.push(Object.assign(held, { vx, vy, spin: vx / held.r, still: 0 }));
      held = null;
    };

    on("pointerdown", (event) => {
      grabbed = false;
      if (event.target.closest?.(CONTROLS)) return;
      if (!ready() || held || !event.isPrimary || event.button !== 0) return;
      const { clientX: x, clientY: y } = event;
      const ball = ballAt(x, y);
      const partners = new Set(ball && balls.filter((b) => b.on === ball || ball.on === b));
      if (ball) {
        balls = balls.filter((other) => other !== ball);
        held = Object.assign(ball, { on: null, asleep: false, vx: 0, vy: 0, spin: 0, shoved: 0 });
      } else {
        if (!pileAt(x, y)) return;
        const fresh = newBall(x, y);
        gather(fresh, x, 16, 130);
        if (!fresh.volume) return;
        held = fresh;
      }
      event.preventDefault();
      grabbed = true;
      trail = [];
      carry(event);
      Object.assign(hand, { x: held.x, y: held.y, vx: 0, vy: 0 });
      hand.skip = partners;
    });

    on("pointermove", (event) => {
      if (!event.isPrimary) return;
      if (!held) return;
      carry(event);
      if (held.y + held.r > surface(held.x)) gather(held, held.x, held.r, 40);
    });

    on("pointerup", (event) => {
      if (!held || !event.isPrimary) return;
      carry(event);
      const [from] = trail;
      const seconds = Math.max((event.timeStamp - from.t) / 1000, 0.016);
      const vx = (event.clientX - from.x) / seconds;
      const vy = (event.clientY - from.y) / seconds;
      const limit = Math.min(1, 2600 / Math.hypot(vx, vy));
      letGo(vx * limit, vy * limit);
    });

    on("pointercancel", (event) => held && event.isPrimary && letGo());

    const onTouchStart = (event) => {
      const { clientX: x, clientY: y } = event.touches[0];
      if (!event.target.closest?.(CONTROLS) && ready() && (held || ballAt(x, y) || pileAt(x, y))) event.preventDefault();
    };
    on("touchstart", onTouchStart, { passive: false });
    on("touchmove", (event) => held && event.preventDefault(), { passive: false });
    on("selectstart", (event) => held && event.preventDefault());

    on(
      "click",
      (event) => {
        if (!grabbed || !event.detail) return;
        grabbed = false;
        event.preventDefault();
        event.stopPropagation();
      },
      { capture: true },
    );

    const resize = () => {
      const w = sky.canvas.clientWidth;
      const h = sky.canvas.clientHeight;
      const covered = width;
      for (const ball of balls) ball.y += h - height;
      width = w;
      height = h;
      for (const [c, tall] of [[sky, h], [ground, GROUND], [play, h]]) {
        c.canvas.width = Math.round(w * DPR);
        c.canvas.height = Math.round(tall * DPR);
        c.setTransform(DPR, 0, 0, DPR, 0, 0);
      }
      pile = pile.filter((grain) => grain.x < w);
      columns = new Array(Math.ceil(w / CELL)).fill(0);
      for (const grain of pile) thicken(grain, 1);
      if (w > covered) cover(covered, w);
      for (const ball of balls) {
        ball.x = Math.min(ball.x, w - ball.r);
        ball.asleep = false;
      }
      stale = drawn = true;
    };

    const slide = (dt) => {
      if (level === Number(running)) return;
      level = clamp(level + (running ? dt : -dt) / RISE, 0, 1);
      const sunk = 1 - level * level * (3 - 2 * level);
      ground.canvas.style.transform = `translateY(${sunk * GROUND}px)`;
    };

    const stepDropped = (dt) => {
      for (const ball of dropped) {
        ball.vy += GRAVITY * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.angle += ball.spin * dt;
      }
      dropped = dropped.filter((ball) => ball.y - ball.r - 20 < height);
    };

    const leave = () => {
      running = false;
      air = air.filter((p) => p.y > -p.s);
      dropped.push(...balls);
      if (held) dropped.push(held);
      balls = [];
      held = null;
    };

    const resume = () => {
      running = true;
      if (!level) {
        pile = [];
        columns.fill(0);
        cover(0, width);
        stale = true;
      }
      pour();
    };

    const teardown = () => {
      listening.abort();
      for (const c of [sky, ground, play]) c.canvas.remove();
      gone();
    };

    let last = 0;
    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      slide(dt);
      stepHand(dt);
      stepBalls(dt);
      stepDropped(dt);
      stepAir(dt, now / 1000);
      paintSky();
      if (stale) paintGround();
      paintPlay();
      if (running || level || air.length || dropped.length) requestAnimationFrame(frame);
      else teardown();
    };

    on("resize", resize);
    resize();
    pour();
    requestAnimationFrame(frame);

    return { running: () => running, leave, resume };
  };

  const today = seasonOf(new Date());
  if (!today || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const asked = new URLSearchParams(location.search).get("season") ?? DEFAULT;
  const name = asked === "auto" ? today : asked;
  let current = null;
  const begin = (key) => {
    const run = start(SEASONS[key], () => {
      if (current === run) current = null;
    });
    current = Object.assign(run, { key });
  };
  if (Object.hasOwn(SEASONS, name)) begin(name);

  const toggle = () => {
    if (current?.running()) current.leave();
    else if (current?.key === today) current.resume();
    else begin(today);
  };

  document.querySelector(CONTROLS)?.addEventListener("click", toggle);
})();
