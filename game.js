/* ─────────────────────────────────────────────
   Mochi Mash!  —  A button-mash mochi game
   ───────────────────────────────────────────── */

// ── Sound Manager ──────────────────────────────

class SoundManager {
  constructor() {
    this.ctx = null;
    this.ready = false;
  }

  init() {
    if (this.ready) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ready = true;
  }

  _play(freq, type, duration, volume = 0.3, detune = 0) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  _noise(duration, volume = 0.15, filterFreq = 1000) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
    src.stop(ctx.currentTime + duration);
  }

  hit() {
    this._play(90, 'sine', 0.18, 0.4);
    this._play(55, 'sine', 0.25, 0.25);
    this._noise(0.1, 0.12, 600);
  }

  pat() {
    this._noise(0.08, 0.1, 1200);
    this._play(300, 'sine', 0.06, 0.08);
  }

  countTick() {
    this._play(660, 'sine', 0.12, 0.2);
  }

  countGo() {
    this._play(880, 'sine', 0.15, 0.3);
    this._play(1100, 'sine', 0.2, 0.2);
  }

  gameOver() {
    if (!this.ready) return;
    const ctx = this.ctx;
    [0, 0.12, 0.24, 0.42].forEach((delay, i) => {
      const freqs = [523, 659, 784, 1047];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freqs[i];
      gain.gain.setValueAtTime(0, ctx.currentTime + delay);
      gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.5);
    });
  }
}

// ── Particle System ────────────────────────────

class Particle {
  constructor(x, y, vx, vy, size, color, life, type = 'circle') {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.type = type;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 4;
    this.gravity = 150;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
    this.life -= dt;
    this.rotation += this.rotSpeed * dt;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.globalAlpha = alpha;

    if (this.type === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, this.size, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
    } else if (this.type === 'star') {
      ctx.fillStyle = this.color;
      this._drawStar(ctx, 0, 0, this.size);
    } else if (this.type === 'petal') {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, this.size * 0.6, this.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'steam') {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(0, 0, this.size * (1.5 - alpha), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawStar(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const method = i === 0 ? 'moveTo' : 'lineTo';
      ctx[method](cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.fill();
  }

  get alive() {
    return this.life > 0;
  }
}

// ── Sakura Petal (background) ──────────────────

class SakuraPetal {
  constructor(canvasW, canvasH) {
    this.canvasW = canvasW;
    this.canvasH = canvasH;
    this.reset(true);
  }

  reset(initial = false) {
    this.x = Math.random() * this.canvasW * 1.2 - this.canvasW * 0.1;
    this.y = initial ? Math.random() * this.canvasH : -20;
    this.size = 3 + Math.random() * 5;
    this.speedY = 15 + Math.random() * 25;
    this.speedX = 8 + Math.random() * 15;
    this.wobbleSpeed = 1 + Math.random() * 2;
    this.wobbleAmp = 15 + Math.random() * 25;
    this.wobbleOffset = Math.random() * Math.PI * 2;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 2;
    this.alpha = 0.15 + Math.random() * 0.2;
    const pinkHue = 340 + Math.random() * 20;
    this.color = `hsla(${pinkHue}, 80%, 82%, ${this.alpha})`;
  }

  update(dt, time) {
    this.y += this.speedY * dt;
    this.x += this.speedX * dt + Math.sin(time * this.wobbleSpeed + this.wobbleOffset) * this.wobbleAmp * dt;
    this.rotation += this.rotSpeed * dt;

    if (this.y > this.canvasH + 20 || this.x > this.canvasW + 40) {
      this.reset();
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.size * 0.5, this.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ── Main Game ──────────────────────────────────

class MochiGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.sound = new SoundManager();

    this.dpr = window.devicePixelRatio || 1;
    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.state = 'menu';
    this.score = 0;
    this.timeLeft = 30;
    this.totalTime = 30;
    this.nextAction = 'hit';
    this.countdownValue = 3;

    this.malletAnim = 0;
    this.handAnim = 0;
    this.malletActive = false;
    this.handActive = false;
    this.animSpeed = 7;

    this.mochiSquish = 0;
    this.mochiSquishVel = 0;
    this.mochiWobble = 0;
    this.tilt = 0.6;

    this.shakeAmount = 0;
    this.shakeDecay = 10;

    this.particles = [];
    this.sakura = [];
    for (let i = 0; i < 20; i++) {
      this.sakura.push(new SakuraPetal(this.w, this.h));
    }

    this.steamTimer = 0;
    this.lastTime = 0;
    this.gameTime = 0;

    this.elements = {
      startScreen: document.getElementById('start-screen'),
      countdownScreen: document.getElementById('countdown-screen'),
      countdownNumber: document.getElementById('countdown-number'),
      gameoverScreen: document.getElementById('gameover-screen'),
      ratingIcon: document.getElementById('rating-icon'),
      ratingText: document.getElementById('rating-text'),
      finalScore: document.getElementById('final-score'),
      finalCps: document.getElementById('final-cps'),
      leaderboardList: document.getElementById('leaderboard-list'),
      hud: document.getElementById('hud'),
      timerBar: document.getElementById('timer-bar'),
      timerText: document.getElementById('timer-text'),
      scoreValue: document.getElementById('score-value'),
      actionIndicator: document.getElementById('action-indicator'),
      startBtn: document.getElementById('start-btn'),
      replayBtn: document.getElementById('replay-btn'),
    };

    this.bindInput();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  resize() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.cx = this.w / 2;
    this.cy = this.h / 2;
    this.scale = Math.min(this.w / 800, this.h / 600);

    if (this.sakura) {
      this.sakura.forEach(p => {
        p.canvasW = this.w;
        p.canvasH = this.h;
      });
    }
  }

  bindInput() {
    const handleAction = (e) => {
      if (e.type === 'keydown' && e.code !== 'Space') return;
      if (e.type === 'keydown' && e.repeat) return;
      if (e.type === 'keydown') e.preventDefault();

      this.sound.init();

      if (this.state === 'playing') {
        this.handleGameClick();
      }
    };

    window.addEventListener('mousedown', handleAction);
    window.addEventListener('keydown', handleAction);

    this.elements.startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.sound.init();
      this.startCountdown();
    });

    this.elements.replayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.sound.init();
      this.restart();
    });
  }

  startCountdown() {
    if (this.state !== 'menu') return;
    this.state = 'countdown';
    this.countdownValue = 3;

    this.elements.startScreen.classList.add('fade-out');
    setTimeout(() => {
      this.elements.startScreen.classList.add('hidden');
      this.elements.startScreen.classList.remove('fade-out');
    }, 400);

    this.elements.countdownScreen.classList.remove('hidden');
    this.showCountdownNumber(3);
  }

  showCountdownNumber(num) {
    const el = this.elements.countdownNumber;

    if (num > 0) {
      el.textContent = num;
      el.style.animation = 'none';
      el.offsetHeight;
      el.style.animation = 'countPulse 0.8s ease-out';
      this.sound.countTick();

      setTimeout(() => this.showCountdownNumber(num - 1), 900);
    } else {
      el.textContent = 'GO!';
      el.style.animation = 'none';
      el.offsetHeight;
      el.style.animation = 'countGo 0.5s ease-out';
      this.sound.countGo();

      setTimeout(() => {
        this.elements.countdownScreen.classList.add('hidden');
        this.beginGame();
      }, 600);
    }
  }

  beginGame() {
    this.state = 'playing';
    this.score = 0;
    this.timeLeft = this.totalTime;
    this.nextAction = 'hit';
    this.mochiSquish = 0;
    this.mochiSquishVel = 0;
    this.particles = [];

    this.elements.hud.classList.remove('hidden');
    this.elements.scoreValue.textContent = '0';
    this.updateHUD();
  }

  handleGameClick() {
    this.score++;

    if (this.nextAction === 'hit') {
      this.malletActive = true;
      this.malletAnim = 0;
      this.mochiSquishVel = 12;
      this.shakeAmount = 4 * this.scale;
      this.sound.hit();
      this.spawnHitParticles();
      this.nextAction = 'adjust';
    } else {
      this.handActive = true;
      this.handAnim = 0;
      this.mochiSquishVel = -4;
      this.shakeAmount = 1.5 * this.scale;
      this.sound.pat();
      this.spawnPatParticles();
      this.nextAction = 'hit';
    }

    this.elements.scoreValue.textContent = this.score;
    this.elements.scoreValue.classList.add('bump');
    setTimeout(() => this.elements.scoreValue.classList.remove('bump'), 80);
  }

  spawnHitParticles() {
    const mochiX = this.cx;
    const mochiY = this.cy;

    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (120 + Math.random() * 200) * this.scale;
      this.particles.push(new Particle(
        mochiX + (Math.random() - 0.5) * 40 * this.scale,
        mochiY + (Math.random() - 0.5) * 40 * this.scale,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 50 * this.scale,
        (2 + Math.random() * 4) * this.scale,
        `hsl(${40 + Math.random() * 15}, ${60 + Math.random() * 20}%, ${88 + Math.random() * 10}%)`,
        0.5 + Math.random() * 0.5
      ));
    }

    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (40 + Math.random() * 80) * this.scale;
      this.particles.push(new Particle(
        mochiX + (Math.random() - 0.5) * 30 * this.scale,
        mochiY + (Math.random() - 0.5) * 30 * this.scale,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 40 * this.scale,
        (4 + Math.random() * 4) * this.scale,
        `hsla(50, 100%, 96%, 0.7)`,
        0.3 + Math.random() * 0.3,
        'star'
      ));
    }
  }

  spawnPatParticles() {
    const mochiX = this.cx;
    const mochiY = this.cy;

    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (60 + Math.random() * 100) * this.scale;
      this.particles.push(new Particle(
        mochiX + (Math.random() - 0.5) * 50 * this.scale,
        mochiY + (Math.random() - 0.5) * 50 * this.scale,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 30 * this.scale,
        (2 + Math.random() * 3) * this.scale,
        `hsl(40, 50%, 95%)`,
        0.4 + Math.random() * 0.3
      ));
    }
  }

  endGame() {
    this.state = 'gameover';
    this.elements.hud.classList.add('hidden');
    this.sound.gameOver();

    const rating = this.getRating(this.score);
    const cps = (this.score / this.totalTime).toFixed(1);

    this.elements.ratingIcon.textContent = rating.icon;
    this.elements.ratingText.textContent = rating.title;
    this.elements.finalScore.textContent = `${this.score} hits`;
    this.elements.finalCps.textContent = `${cps} hits/sec`;

    this.saveScore(this.score);
    this.renderLeaderboard();

    this.elements.gameoverScreen.classList.remove('hidden');
  }

  getRating(score) {
    if (score >= 250) return { icon: '⛩️', title: 'Mochi God!' };
    if (score >= 200) return { icon: '👑', title: 'Mochi Legend!' };
    if (score >= 150) return { icon: '🏆', title: 'Mochi Master!' };
    if (score >= 100) return { icon: '✨', title: 'Mochi Artisan!' };
    if (score >= 60) return { icon: '🍡', title: 'Mochi Apprentice' };
    if (score >= 30) return { icon: '🍚', title: 'Rice Roller' };
    return { icon: '🌾', title: 'Beginner Baker' };
  }

  saveScore(score) {
    const scores = this.getScores();
    scores.push({ score, date: Date.now() });
    scores.sort((a, b) => b.score - a.score);
    localStorage.setItem('mochiMash_scores', JSON.stringify(scores.slice(0, 10)));
  }

  getScores() {
    try {
      return JSON.parse(localStorage.getItem('mochiMash_scores')) || [];
    } catch {
      return [];
    }
  }

  renderLeaderboard() {
    const scores = this.getScores();
    const list = this.elements.leaderboardList;
    list.innerHTML = '';

    if (scores.length === 0) {
      list.innerHTML = '<li style="justify-content:center;color:#b08060;">No scores yet!</li>';
      return;
    }

    scores.forEach((entry, i) => {
      const li = document.createElement('li');
      const isCurrent = entry.score === this.score && i === scores.findIndex(e => e.score === this.score);
      if (isCurrent) li.classList.add('current-score');

      const dateStr = new Date(entry.date).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric'
      });

      const spanHits = document.createElement('span');
      spanHits.textContent = `${entry.score} hits`;
      const spanCps = document.createElement('span');
      spanCps.className = 'lb-score';
      spanCps.textContent = `${(entry.score / this.totalTime).toFixed(1)}/s`;
      const spanDate = document.createElement('span');
      spanDate.className = 'lb-date';
      spanDate.textContent = dateStr;
      li.append(spanHits, spanCps, spanDate);
      list.appendChild(li);
    });
  }

  restart() {
    if (this.state !== 'gameover') return;
    this.state = 'menu';
    this.elements.gameoverScreen.classList.add('hidden');
    this.malletActive = false;
    this.handActive = false;
    this.malletAnim = 0;
    this.handAnim = 0;
    this.mochiSquish = 0;
    this.mochiSquishVel = 0;
    this.particles = [];
    this.shakeAmount = 0;
    this.startCountdown();
  }

  updateHUD() {
    const pct = Math.max(0, this.timeLeft / this.totalTime) * 100;
    this.elements.timerBar.style.width = pct + '%';
    this.elements.timerText.textContent = Math.max(0, this.timeLeft).toFixed(2);

    if (pct < 20) {
      this.elements.timerBar.classList.add('low');
    } else {
      this.elements.timerBar.classList.remove('low');
    }
  }

  // ── Game Loop ──

  loop(timestamp) {
    if (!this.lastTime) this.lastTime = timestamp;
    const rawDt = (timestamp - this.lastTime) / 1000;
    const dt = Math.min(rawDt, 0.05);
    this.lastTime = timestamp;
    this.gameTime += dt;

    this.update(dt);
    this.render();
    requestAnimationFrame(this.loop);
  }

  update(dt) {
    this.sakura.forEach(p => p.update(dt, this.gameTime));

    if (this.state === 'playing') {
      this.timeLeft -= dt;
      this.updateHUD();

      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.updateHUD();
        this.endGame();
        return;
      }
    }

    if (this.malletActive) {
      this.malletAnim += dt * this.animSpeed;
      if (this.malletAnim >= 1) {
        this.malletActive = false;
        this.malletAnim = 0;
      }
    }

    if (this.handActive) {
      this.handAnim += dt * this.animSpeed;
      if (this.handAnim >= 1) {
        this.handActive = false;
        this.handAnim = 0;
      }
    }

    const stiffness = 180;
    const damping = 12;
    this.mochiSquishVel += (-this.mochiSquish * stiffness - this.mochiSquishVel * damping) * dt;
    this.mochiSquish += this.mochiSquishVel * dt;

    this.shakeAmount *= Math.max(0, 1 - this.shakeDecay * dt);
    if (this.shakeAmount < 0.2) this.shakeAmount = 0;

    this.particles = this.particles.filter(p => {
      p.update(dt);
      return p.alive;
    });

    if (this.state === 'playing' || this.state === 'countdown') {
      this.steamTimer += dt;
      if (this.steamTimer > 0.3) {
        this.steamTimer = 0;
        const mochiX = this.cx;
        const mochiY = this.cy;
        this.particles.push(new Particle(
          mochiX + (Math.random() - 0.5) * 40 * this.scale,
          mochiY,
          (Math.random() - 0.5) * 15 * this.scale,
          -(20 + Math.random() * 30) * this.scale,
          (3 + Math.random() * 4) * this.scale,
          'rgba(255,255,255,0.15)',
          1.5 + Math.random(),
          'steam'
        ));
      }
    }
  }

  // ── Rendering ──

  render() {
    const { ctx, w, h, cx, cy, scale } = this;

    ctx.save();

    if (this.shakeAmount > 0) {
      const sx = (Math.random() - 0.5) * this.shakeAmount * 2;
      const sy = (Math.random() - 0.5) * this.shakeAmount * 2;
      ctx.translate(sx, sy);
    }

    this.drawBackground(ctx, w, h);
    this.sakura.forEach(p => p.draw(ctx));
    this.drawTable(ctx, w, h, cx, cy, scale);
    this.drawUsu(ctx, cx, cy, scale);
    this.drawMochi(ctx, cx, cy, scale);

    this.particles.forEach(p => p.draw(ctx));

    if (this.malletActive) {
      this.drawMallet(ctx, cx, cy, scale, this.malletAnim);
    }
    if (this.handActive) {
      this.drawHands(ctx, cx, cy, scale, this.handAnim);
    }

    ctx.restore();
  }

  drawBackground(ctx, w, h) {
    const horizonY = h * 0.32;

    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#b8d4e8');
    sky.addColorStop(0.6, '#d4e4f0');
    sky.addColorStop(1, '#f5e0c8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizonY + 10);

    ctx.fillStyle = '#e8d8b0';
    ctx.beginPath();
    ctx.moveTo(0, horizonY - 30);
    ctx.quadraticCurveTo(w * 0.15, horizonY - 65, w * 0.3, horizonY - 45);
    ctx.quadraticCurveTo(w * 0.45, horizonY - 80, w * 0.55, horizonY - 55);
    ctx.quadraticCurveTo(w * 0.7, horizonY - 30, w * 0.85, horizonY - 60);
    ctx.quadraticCurveTo(w * 0.95, horizonY - 40, w, horizonY - 50);
    ctx.lineTo(w, horizonY + 10);
    ctx.lineTo(0, horizonY + 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#c8d8a0';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.quadraticCurveTo(w * 0.2, horizonY - 25, w * 0.4, horizonY - 10);
    ctx.quadraticCurveTo(w * 0.6, horizonY - 30, w * 0.8, horizonY - 8);
    ctx.quadraticCurveTo(w * 0.9, horizonY - 18, w, horizonY - 5);
    ctx.lineTo(w, horizonY + 10);
    ctx.lineTo(0, horizonY + 10);
    ctx.closePath();
    ctx.fill();

    this._drawTree(ctx, w * 0.02, horizonY + 10, 50, '#6b4020', '#e8a0b0');
    this._drawTree(ctx, w * 0.35, horizonY - 3, 55, '#6b4020', '#f0b0c0');
    this._drawTree(ctx, w * 0.62, horizonY + 3, 50, '#6b4020', '#e8a0b0');
    this._drawTree(ctx, w * 0.97, horizonY + 5, 45, '#6b4020', '#f0b8c5');

    const ground = ctx.createLinearGradient(0, horizonY, 0, h);
    ground.addColorStop(0, '#b8a878');
    ground.addColorStop(0.15, '#c4a870');
    ground.addColorStop(0.4, '#c8a060');
    ground.addColorStop(1, '#b89050');
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    ctx.strokeStyle = 'rgba(100,70,30,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const y = horizonY + (h - horizonY) * (i / 8) + 15;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + 2, w * 0.7, y - 1, w, y + 1);
      ctx.stroke();
    }

    for (let i = 0; i < 20; i++) {
      const gx = Math.random() * w;
      const gy = horizonY + 20 + Math.random() * (h - horizonY - 30);
      ctx.fillStyle = `rgba(90,65,30,${0.03 + Math.random() * 0.03})`;
      ctx.beginPath();
      ctx.arc(gx, gy, 1 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawTree(ctx, x, y, size, trunkColor, canopyColor) {
    ctx.fillStyle = trunkColor;
    ctx.fillRect(x - size * 0.08, y - size * 0.6, size * 0.16, size * 0.6);

    ctx.fillStyle = canopyColor;
    ctx.beginPath();
    ctx.arc(x, y - size * 0.7, size * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - size * 0.3, y - size * 0.5, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + size * 0.3, y - size * 0.55, size * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTable(ctx, w, h, cx, cy, s) {
  }

  drawCrowd(ctx, w, h, cx, cy, s) {
    const backY = cy - 95 * s;
    const midY = cy - 30 * s;
    const frontY = cy + 110 * s;

    const backRow = [
      { x: cx - 175 * s, sz: 0.7 },
      { x: cx - 110 * s, sz: 0.73 },
      { x: cx - 50 * s, sz: 0.68 },
      { x: cx + 20 * s, sz: 0.72 },
      { x: cx + 85 * s, sz: 0.69 },
      { x: cx + 150 * s, sz: 0.74 },
    ];

    const midLeft = [
      { x: cx - 190 * s, sz: 0.88 },
      { x: cx - 240 * s, sz: 0.82 },
      { x: cx - 155 * s, sz: 0.85 },
    ];

    const midRight = [
      { x: cx + 190 * s, sz: 0.88 },
      { x: cx + 245 * s, sz: 0.82 },
      { x: cx + 160 * s, sz: 0.85 },
    ];

    const frontLeft = [
      { x: cx - 180 * s, sz: 1.05 },
      { x: cx - 235 * s, sz: 1.0 },
      { x: cx - 140 * s, sz: 1.08 },
    ];

    const frontRight = [
      { x: cx + 185 * s, sz: 1.05 },
      { x: cx + 240 * s, sz: 1.0 },
      { x: cx + 145 * s, sz: 1.08 },
    ];

    const hairColors = ['#2a1a0e', '#3d2818', '#1a1015', '#4a3020', '#201510', '#352215'];
    const clothColors = [
      '#8b4060', '#4a6080', '#607848', '#906830',
      '#6850a0', '#a05050', '#486068', '#807040',
      '#c06858', '#5870a0', '#708850', '#985880',
    ];

    const rng = (i) => {
      const v = Math.sin(42 + i * 127.1) * 43758.5453;
      return v - Math.floor(v);
    };

    let idx = 0;
    const base = 48 * s;

    const drawRow = (row, rowY) => {
      row.forEach((p) => {
        const bobble = Math.sin(this.gameTime * 1.5 + idx * 1.7) * 2 * s;
        this._drawSpectator(ctx, p.x, rowY + bobble, base * p.sz,
          hairColors[idx % hairColors.length],
          clothColors[idx % clothColors.length],
          rng(idx));
        idx++;
      });
    };

    drawRow(backRow, backY);
    drawRow(midLeft, midY);
    drawRow(midRight, midY);
    drawRow(frontLeft, frontY);
    drawRow(frontRight, frontY);
  }

  _drawSpectator(ctx, x, y, size, hairColor, clothColor, variant) {
    const s = size;

    ctx.fillStyle = clothColor;
    ctx.beginPath();
    ctx.moveTo(x - s * 1.1, y + s * 2.2);
    ctx.quadraticCurveTo(x - s * 1.2, y + s * 0.3, x, y + s * 0.1);
    ctx.quadraticCurveTo(x + s * 1.2, y + s * 0.3, x + s * 1.1, y + s * 2.2);
    ctx.closePath();
    ctx.fill();

    const sash = variant > 0.5 ? '#c8a850' : '#d4d0c8';
    ctx.strokeStyle = sash;
    ctx.lineWidth = s * 0.15;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.6, y + s * 0.8);
    ctx.quadraticCurveTo(x, y + s * 0.95, x + s * 0.6, y + s * 0.8);
    ctx.stroke();

    ctx.fillStyle = '#f5dcc0';
    ctx.beginPath();
    ctx.arc(x, y - s * 0.15, s * 0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(x, y - s * 0.35, s * 0.72, Math.PI, Math.PI * 2.15);
    ctx.fill();

    if (variant > 0.6) {
      ctx.beginPath();
      ctx.arc(x, y - s * 0.9, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#1a100a';
    ctx.beginPath();
    ctx.arc(x - s * 0.22, y - s * 0.15, s * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + s * 0.22, y - s * 0.15, s * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e8a090';
    ctx.beginPath();
    ctx.arc(x - s * 0.35, y + s * 0.05, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + s * 0.35, y + s * 0.05, s * 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#c08070';
    ctx.lineWidth = s * 0.08;
    ctx.beginPath();
    ctx.arc(x, y + s * 0.12, s * 0.15, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }

  drawUsu(ctx, cx, cy, s) {
    const x = cx;
    const y = cy;
    const t = this.tilt;
    const outerRx = 110 * s;
    const outerRy = outerRx * t;
    const innerRx = 88 * s;
    const innerRy = innerRx * t;
    const wallHeight = 35 * s;

    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(x + 3 * s, y + 6 * s, outerRx + 3 * s, outerRy + 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    const wallGrad = ctx.createLinearGradient(x, y, x, y + wallHeight);
    wallGrad.addColorStop(0, '#6b3a1a');
    wallGrad.addColorStop(0.4, '#5c3318');
    wallGrad.addColorStop(1, '#4a2810');
    ctx.fillStyle = wallGrad;
    ctx.beginPath();
    ctx.ellipse(x, y, outerRx, outerRy, 0, 0, Math.PI);
    ctx.ellipse(x, y + wallHeight, outerRx, outerRy, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    const wallShine = ctx.createLinearGradient(x - outerRx, 0, x + outerRx, 0);
    wallShine.addColorStop(0, 'rgba(0,0,0,0.15)');
    wallShine.addColorStop(0.3, 'rgba(255,255,255,0.06)');
    wallShine.addColorStop(0.5, 'rgba(255,255,255,0.1)');
    wallShine.addColorStop(0.7, 'rgba(255,255,255,0.06)');
    wallShine.addColorStop(1, 'rgba(0,0,0,0.15)');
    ctx.fillStyle = wallShine;
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = `rgba(80,40,15,0.06)`;
      ctx.lineWidth = 0.8 * s;
      const wy = y + wallHeight * (i + 1) / 5;
      ctx.beginPath();
      ctx.ellipse(x, wy, outerRx - 1 * s, outerRy - 1 * s, 0, 0.05, Math.PI - 0.05);
      ctx.stroke();
    }

    const rimGrad = ctx.createLinearGradient(x - outerRx, 0, x + outerRx, 0);
    rimGrad.addColorStop(0, '#6b3a1a');
    rimGrad.addColorStop(0.3, '#9e6b3a');
    rimGrad.addColorStop(0.5, '#a87840');
    rimGrad.addColorStop(0.7, '#9e6b3a');
    rimGrad.addColorStop(1, '#6b3a1a');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.ellipse(x, y, outerRx, outerRy, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4a2a10';
    ctx.lineWidth = 2 * s;
    ctx.stroke();

    ctx.strokeStyle = '#8b5a2e';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.ellipse(x, y, innerRx + 2 * s, innerRy + 2 * s, 0, 0, Math.PI * 2);
    ctx.stroke();

    const innerGrad = ctx.createRadialGradient(x - 8 * s, y - 5 * s, 0, x, y, innerRx);
    innerGrad.addColorStop(0, '#4a2810');
    innerGrad.addColorStop(0.6, '#3d200e');
    innerGrad.addColorStop(1, '#2a1508');
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.ellipse(x, y, innerRx, innerRy, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMochi(ctx, cx, cy, s) {
    const t = this.tilt;
    const baseRx = 60 * s;
    const baseRy = baseRx * (t + 0.25);
    const squish = this.mochiSquish * s;
    const rx = baseRx + squish * 4;
    const ry = baseRy + squish * 2;
    const wobble = Math.sin(this.gameTime * 2) * 1.5 * s * (Math.abs(this.mochiSquish) * 0.3 + 0.05);
    const kx = 0.552284749831;
    const ky = kx;

    ctx.save();
    ctx.translate(cx, cy);

    const mochiGrad = ctx.createRadialGradient(-rx * 0.15, -ry * 0.2, 0, 0, 0, rx * 1.1);
    mochiGrad.addColorStop(0, '#fff8f0');
    mochiGrad.addColorStop(0.4, '#fef3e8');
    mochiGrad.addColorStop(0.75, '#f5e6d0');
    mochiGrad.addColorStop(1, '#e8d5b8');

    ctx.fillStyle = mochiGrad;
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * kx + wobble, -ry, rx, -ry * ky, rx + wobble, 0);
    ctx.bezierCurveTo(rx, ry * ky + wobble, rx * kx, ry, 0, ry + wobble);
    ctx.bezierCurveTo(-rx * kx - wobble, ry, -rx, ry * ky, -rx - wobble, 0);
    ctx.bezierCurveTo(-rx, -ry * ky - wobble, -rx * kx, -ry, 0, -ry);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.2, -ry * 0.25, rx * 0.25, ry * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.ellipse(rx * 0.12, -ry * 0.15, rx * 0.1, ry * 0.08, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawMallet(ctx, cx, cy, s, progress) {
    const t = progress;

    const pivotX = cx - 280 * s;
    const pivotY = cy + 15 * s;

    const restAngle = -0.5;
    const impactAngle = 0.05;

    let angle;
    if (t < 0.25) {
      const p = t / 0.25;
      const ease = p * p * p;
      angle = restAngle + (impactAngle - restAngle) * ease;
    } else if (t < 0.4) {
      const p = (t - 0.25) / 0.15;
      const bounce = Math.sin(p * Math.PI) * 0.1;
      angle = impactAngle + bounce;
    } else {
      const p = (t - 0.4) / 0.6;
      const ease = 1 - (1 - p) * (1 - p);
      angle = impactAngle + (restAngle - impactAngle) * ease;
    }

    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);

    const handleLen = 270 * s;
    const handleW = 18 * s;
    const headLen = 72 * s;
    const headW = 42 * s;

    const handleGrad = ctx.createLinearGradient(0, -handleW, 0, handleW);
    handleGrad.addColorStop(0, '#8b6914');
    handleGrad.addColorStop(0.3, '#c49a3c');
    handleGrad.addColorStop(0.5, '#d4aa4c');
    handleGrad.addColorStop(0.7, '#c49a3c');
    handleGrad.addColorStop(1, '#8b6914');

    ctx.fillStyle = handleGrad;
    ctx.beginPath();
    ctx.roundRect(0, -handleW / 2, handleLen, handleW, 4 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,50,10,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const headGrad = ctx.createLinearGradient(0, -headLen / 2, 0, headLen / 2);
    headGrad.addColorStop(0, '#907020');
    headGrad.addColorStop(0.3, '#c8a040');
    headGrad.addColorStop(0.5, '#d8b050');
    headGrad.addColorStop(0.7, '#c8a040');
    headGrad.addColorStop(1, '#907020');

    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.roundRect(handleLen - headW * 0.4, -headLen / 2, headW, headLen, 6 * s);
    ctx.fill();

    ctx.strokeStyle = 'rgba(80,50,10,0.25)';
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(handleLen - headW * 0.3, -headLen / 2 + 4 * s, headW * 0.5, headLen * 0.35, 3 * s);
    ctx.fill();

    ctx.restore();
  }

  drawHands(ctx, cx, cy, s, progress) {
    const t = progress;
    let yOff, spread;

    if (t < 0.25) {
      const p = t / 0.25;
      const ease = 1 - (1 - p) * (1 - p);
      yOff = 220 * s - ease * 200 * s;
      spread = 55 * s;
    } else if (t < 0.5) {
      const p = (t - 0.25) / 0.25;
      yOff = 20 * s + Math.sin(p * Math.PI) * 5 * s;
      spread = 55 * s - p * 15 * s;
    } else {
      const p = (t - 0.5) / 0.5;
      const ease = p * p;
      yOff = 20 * s + ease * 200 * s;
      spread = 40 * s + ease * 15 * s;
    }

    const baseY = cy + 20 * s + yOff;

    this._drawHand(ctx, cx - spread, baseY, s, false);
    this._drawHand(ctx, cx + spread, baseY, s, true);
  }

  _drawHand(ctx, x, y, s, mirror) {
    ctx.save();
    ctx.translate(x, y);
    if (mirror) ctx.scale(-1, 1);

    const skinBase = '#fdd9b5';
    const skinShadow = '#f0c090';

    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.roundRect(-18 * s, -5 * s, 36 * s, 45 * s, 10 * s);
    ctx.fill();

    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.roundRect(-16 * s, -8 * s, 32 * s, 40 * s, 10 * s);
    ctx.fill();

    const fingerW = 7 * s;
    const fingerPositions = [
      { x: -11 * s, y: -22 * s, h: 20 * s },
      { x: -3 * s, y: -26 * s, h: 24 * s },
      { x: 5 * s, y: -25 * s, h: 22 * s },
      { x: 12 * s, y: -20 * s, h: 18 * s },
    ];

    fingerPositions.forEach(f => {
      ctx.fillStyle = skinBase;
      ctx.beginPath();
      ctx.roundRect(f.x - fingerW / 2, f.y, fingerW, f.h, fingerW / 2);
      ctx.fill();
    });

    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.ellipse(-4 * s, 5 * s, 8 * s, 12 * s, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ── roundRect polyfill ──

if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (typeof r === 'number') r = [r, r, r, r];
    const [tl, tr, br, bl] = r;
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
    return this;
  };
}

// ── Init ──

window.addEventListener('DOMContentLoaded', () => {
  new MochiGame();
});
