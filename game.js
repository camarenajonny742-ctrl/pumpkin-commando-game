const ASSETS_BASE = "https://camarenajonny742-ctrl.github.io/pumpkin-commando-assets/assets/";

const ASSETS = {
  background: ASSETS_BASE + "background/level_01_background.png",

  coin: ASSETS_BASE + "objects/coin.png",
  pumpkinPower: ASSETS_BASE + "objects/pumpkin_power.png",
  pumpkinProjectile: ASSETS_BASE + "objects/pumpkin_projectile.png",
  burningCar: ASSETS_BASE + "objects/burning_car.png",
  sewerHole: ASSETS_BASE + "objects/sewer_hole.png",

  buttonLeft: ASSETS_BASE + "ui/button_left.png",
  buttonRight: ASSETS_BASE + "ui/button_right.png",
  buttonJump: ASSETS_BASE + "ui/button_jump.png",
  buttonShoot: ASSETS_BASE + "ui/button_shoot.png",
  buttonAttack: ASSETS_BASE + "ui/button_attack.png",
  buttonPumpkin: ASSETS_BASE + "ui/button_pumpkin_power.png"
};

const GAME_W = 900;
const GAME_H = 500;
const WORLD_W = 16000;
const FLOOR_Y = 438;

const DIFFICULTIES = {
  easy: {
    label: "FÁCIL",
    lives: 6,
    enemyHp: 2,
    enemySpeed: 65,
    enemyShootDelay: 2300,
    bossHp: 28,
    ammo: 999999,
    pumpkins: 5
  },
  medium: {
    label: "MEDIO",
    lives: 4,
    enemyHp: 3,
    enemySpeed: 85,
    enemyShootDelay: 1750,
    bossHp: 40,
    ammo: 999999,
    pumpkins: 3
  },
  hard: {
    label: "DIFÍCIL",
    lives: 3,
    enemyHp: 4,
    enemySpeed: 110,
    enemyShootDelay: 1250,
    bossHp: 55,
    ammo: 999999,
    pumpkins: 2
  }
};

function textureExists(scene, key) {
  return scene.textures.exists(key);
}

const AudioEngine = {
  ctx: null,
  musicTimer: null,
  musicStep: 0,

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },

  beep(freq = 440, duration = 0.1, type = "square", gainValue = 0.04, endFreq = null) {
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        this.ctx.currentTime + duration
      );
    }

    gain.gain.setValueAtTime(gainValue, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  },

  noise(duration = 0.15, gainValue = 0.04) {
    if (!this.ctx) return;

    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();

    source.buffer = buffer;
    gain.gain.setValueAtTime(gainValue, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    source.connect(gain);
    gain.connect(this.ctx.destination);

    source.start();
    source.stop(this.ctx.currentTime + duration);
  },

  play(name) {
    this.init();

    if (name === "shoot") {
      this.beep(720, 0.045, "square", 0.035, 280);
    }

    if (name === "jump") {
      this.beep(360, 0.09, "triangle", 0.04, 620);
    }

    if (name === "knife") {
      this.noise(0.06, 0.035);
      this.beep(900, 0.035, "triangle", 0.025, 500);
    }

    if (name === "pumpkin") {
      this.beep(180, 0.08, "sawtooth", 0.05, 90);
      this.noise(0.12, 0.04);
    }

    if (name === "enemyHit") {
      this.beep(180, 0.06, "square", 0.035, 120);
    }

    if (name === "enemyDeath") {
      this.noise(0.18, 0.05);
      this.beep(130, 0.15, "sawtooth", 0.04, 70);
    }

    if (name === "hurt") {
      this.beep(160, 0.12, "sawtooth", 0.045, 90);
    }

    if (name === "playerDeath") {
      this.beep(220, 0.25, "sawtooth", 0.065, 60);
      setTimeout(() => this.noise(0.25, 0.045), 90);
    }

    if (name === "heal") {
      this.beep(520, 0.08, "triangle", 0.04, 720);
      setTimeout(() => this.beep(760, 0.08, "triangle", 0.04, 980), 90);
    }

    if (name === "win") {
      this.beep(520, 0.1, "triangle", 0.05);
      setTimeout(() => this.beep(660, 0.1, "triangle", 0.05), 110);
      setTimeout(() => this.beep(880, 0.16, "triangle", 0.05), 230);
    }
  },

  startMusic() {
    this.init();

    if (this.musicTimer) return;

    const notes = [110, 146, 164, 196, 220, 196, 164, 146];

    this.musicTimer = setInterval(() => {
      const note = notes[this.musicStep % notes.length];
      this.beep(note, 0.12, "triangle", 0.014);
      this.musicStep++;
    }, 300);
  },

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
};

function createMenuButton(scene, x, y, w, h, label, callback) {
  const box = scene.add.rectangle(x, y, w, h, 0x1b1322, 0.95)
    .setStrokeStyle(3, 0xff7b1a)
    .setInteractive({ useHandCursor: true });

  const text = scene.add.text(x, y, label, {
    fontFamily: "Arial",
    fontSize: "22px",
    fontStyle: "bold",
    color: "#ffffff"
  }).setOrigin(0.5);

  box.on("pointerover", () => box.setFillStyle(0x472444, 0.95));
  box.on("pointerout", () => box.setFillStyle(0x1b1322, 0.95));
  box.on("pointerdown", callback);

  return { box, text };
}

class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    this.load.setCORS("anonymous");

    this.load.image("background", ASSETS.background);
    this.load.image("coin", ASSETS.coin);
    this.load.image("pumpkinPower", ASSETS.pumpkinPower);
    this.load.image("pumpkinProjectile", ASSETS.pumpkinProjectile);
    this.load.image("burningCar", ASSETS.burningCar);
    this.load.image("sewerHole", ASSETS.sewerHole);

    this.load.image("buttonLeft", ASSETS.buttonLeft);
    this.load.image("buttonRight", ASSETS.buttonRight);
    this.load.image("buttonJump", ASSETS.buttonJump);
    this.load.image("buttonShoot", ASSETS.buttonShoot);
    this.load.image("buttonAttack", ASSETS.buttonAttack);
    this.load.image("buttonPumpkin", ASSETS.buttonPumpkin);
  }

  create() {
    this.input.addPointer(6);

    if (this.game && this.game.canvas) {
      this.game.canvas.style.touchAction = "none";
    }

    document.body.style.touchAction = "none";
    document.body.style.userSelect = "none";

    this.createStableTextures();
    this.scene.start("MenuScene");
  }

  createStableTextures() {
    const g = this.add.graphics();

    g.clear();
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 8, 8);
    g.generateTexture("pixel", 8, 8);

    g.clear();
    g.fillStyle(0xfff0a0, 1);
    g.fillRect(0, 0, 22, 5);
    g.lineStyle(1, 0x7a4b00, 1);
    g.strokeRect(0, 0, 22, 5);
    g.generateTexture("playerBullet", 22, 5);

    g.clear();
    g.fillStyle(0xff3b1f, 1);
    g.fillCircle(8, 8, 8);
    g.generateTexture("enemyBullet", 16, 16);

    g.clear();
    g.fillStyle(0x22252c, 1);
    g.fillRoundedRect(0, 0, 260, 28, 6);
    g.lineStyle(3, 0xff7b1a, 1);
    g.strokeRoundedRect(0, 0, 260, 28, 6);
    g.fillStyle(0xffffff, 0.14);
    g.fillRect(15, 6, 210, 3);
    g.generateTexture("platformTexture", 260, 28);

    g.clear();
    g.fillStyle(0x7c522c, 1);
    g.fillRoundedRect(0, 0, 58, 48, 5);
    g.lineStyle(4, 0x1a1008, 1);
    g.strokeRoundedRect(0, 0, 58, 48, 5);
    g.fillStyle(0xffd34d, 1);
    g.fillRect(18, 18, 22, 6);
    g.generateTexture("ammoCrate", 58, 48);

    g.clear();
    g.fillStyle(0x000000, 0);
    g.fillRect(0, 0, 48, 48);
    g.fillStyle(0xff2d55, 1);
    g.fillCircle(16, 16, 10);
    g.fillCircle(32, 16, 10);
    g.fillTriangle(6, 20, 42, 20, 24, 43);
    g.lineStyle(3, 0xffffff, 0.9);
    g.strokeCircle(16, 16, 10);
    g.strokeCircle(32, 16, 10);
    g.generateTexture("heartPickup", 48, 48);

    g.clear();
    g.fillStyle(0x000000, 0);
    g.fillRect(0, 0, 70, 92);

    g.fillStyle(0x121018, 1);
    g.fillRoundedRect(18, 25, 34, 55, 8);

    g.fillStyle(0x050506, 1);
    g.fillRoundedRect(14, 30, 42, 58, 8);

    g.fillStyle(0xc89772, 1);
    g.fillCircle(35, 18, 15);

    g.fillStyle(0x0a0a0a, 1);
    g.fillRect(20, 6, 30, 8);

    g.fillStyle(0x000000, 1);
    g.fillCircle(42, 18, 5);
    g.lineStyle(2, 0x000000, 1);
    g.lineBetween(28, 11, 47, 23);

    g.fillStyle(0x080808, 1);
    g.fillRect(20, 78, 12, 13);
    g.fillRect(39, 78, 12, 13);

    g.lineStyle(5, 0x1c1c1c, 1);
    g.lineBetween(52, 42, 64, 54);
    g.lineStyle(3, 0xdedede, 1);
    g.lineBetween(62, 54, 69, 50);

    g.generateTexture("playerStable", 70, 92);

    g.clear();
    g.fillStyle(0x000000, 0);
    g.fillRect(0, 0, 70, 92);

    g.fillStyle(0x16284d, 1);
    g.fillRoundedRect(18, 28, 36, 50, 7);

    g.fillStyle(0xd4a37a, 1);
    g.fillCircle(36, 18, 14);

    g.fillStyle(0x101f40, 1);
    g.fillRect(20, 5, 32, 8);

    g.fillStyle(0x111111, 1);
    g.fillRect(22, 78, 12, 14);
    g.fillRect(40, 78, 12, 14);

    g.lineStyle(5, 0xc7c7c7, 1);
    g.lineBetween(52, 42, 65, 62);

    g.generateTexture("guardStable", 70, 92);

    g.clear();
    g.fillStyle(0x000000, 0);
    g.fillRect(0, 0, 180, 220);

    g.fillStyle(0x4d1111, 1);
    g.fillRoundedRect(48, 65, 86, 120, 18);

    g.fillStyle(0xf2e6d6, 1);
    g.fillCircle(92, 48, 38);

    g.fillStyle(0xff3b1f, 1);
    g.fillCircle(55, 35, 18);
    g.fillCircle(128, 35, 18);

    g.fillStyle(0x000000, 1);
    g.fillCircle(78, 45, 6);
    g.fillCircle(107, 45, 6);

    g.lineStyle(5, 0x000000, 1);
    g.strokeCircle(92, 62, 18);

    g.fillStyle(0xff7b1a, 1);
    g.fillCircle(92, 120, 22);

    g.lineStyle(8, 0x383838, 1);
    g.lineBetween(45, 100, 10, 145);
    g.lineBetween(135, 100, 170, 145);

    g.fillStyle(0x121212, 1);
    g.fillRect(65, 180, 20, 40);
    g.fillRect(100, 180, 20, 40);

    g.generateTexture("bossStable", 180, 220);

    g.destroy();
  }
}

class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
    this.selected = "medium";
  }

  create() {
    this.add.tileSprite(0, 0, GAME_W, GAME_H, "background")
      .setOrigin(0, 0)
      .setAlpha(0.95);

    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.62)
      .setOrigin(0, 0);

    this.add.text(GAME_W / 2, 70, "PUMPKIN COMMANDO", {
      fontFamily: "Arial",
      fontSize: "48px",
      fontStyle: "bold",
      color: "#ff7b1a",
      stroke: "#000000",
      strokeThickness: 8
    }).setOrigin(0.5);

    this.add.text(GAME_W / 2, 125, "Run and Gun 2D • Halloween urbano • Nivel largo con jefe final", {
      fontFamily: "Arial",
      fontSize: "18px",
      color: "#ffffff"
    }).setOrigin(0.5);

    this.add.text(GAME_W / 2, 165, "Vidas, sonido, multitouch y balas infinitas.", {
      fontFamily: "Arial",
      fontSize: "16px",
      color: "#ffd37a"
    }).setOrigin(0.5);

    this.createButton(GAME_W / 2, 240, 270, 60, "JUGAR", () => {
      AudioEngine.init();
      AudioEngine.startMusic();
      this.scene.start("GameScene", { difficulty: this.selected });
    });

    this.diffButtons = {
      easy: this.createButton(260, 330, 135, 48, "FÁCIL", () => this.setDifficulty("easy")),
      medium: this.createButton(450, 330, 135, 48, "MEDIO", () => this.setDifficulty("medium")),
      hard: this.createButton(640, 330, 135, 48, "DIFÍCIL", () => this.setDifficulty("hard"))
    };

    this.setDifficulty(this.selected);

    this.add.text(GAME_W / 2, 426, "← → mover | móvil: disparo + cuchillo + salto a la derecha", {
      fontFamily: "Arial",
      fontSize: "17px",
      color: "#ffffff"
    }).setOrigin(0.5);

    this.input.keyboard.once("keydown-ENTER", () => {
      AudioEngine.init();
      AudioEngine.startMusic();
      this.scene.start("GameScene", { difficulty: this.selected });
    });
  }

  createButton(x, y, w, h, label, callback) {
    const box = this.add.rectangle(x, y, w, h, 0x1b1322, 0.95)
      .setStrokeStyle(3, 0xff7b1a)
      .setInteractive({ useHandCursor: true });

    const text = this.add.text(x, y, label, {
      fontFamily: "Arial",
      fontSize: "22px",
      fontStyle: "bold",
      color: "#ffffff"
    }).setOrigin(0.5);

    box.on("pointerover", () => box.setFillStyle(0x472444, 0.95));
    box.on("pointerout", () => box.setFillStyle(0x1b1322, 0.95));
    box.on("pointerdown", callback);

    return { box, text };
  }

  setDifficulty(key) {
    this.selected = key;

    if (!this.diffButtons) return;

    Object.entries(this.diffButtons).forEach(([diffKey, btn]) => {
      const active = diffKey === this.selected;
      btn.box.setFillStyle(active ? 0xffc447 : 0x1b1322, 0.95);
      btn.box.setStrokeStyle(3, active ? 0xffffff : 0xff7b1a);
      btn.text.setColor(active ? "#111111" : "#ffffff");
    });
  }
}

class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  init(data) {
    this.difficultyKey = data.difficulty || "medium";
    this.rules = DIFFICULTIES[this.difficultyKey];
  }

  create() {
    this.input.addPointer(6);

    this.state = "playing";
    this.zone = 1;
    this.facing = 1;
    this.lastShot = 0;
    this.lastKnife = 0;
    this.lastPumpkin = 0;
    this.hurtUntil = 0;
    this.jumpBufferUntil = 0;
    this.coyoteUntil = 0;
    this.jumpLockUntil = 0;
    this.bossActivated = false;
    this.bossDead = false;

    this.stats = {
      lives: this.rules.lives,
      coins: 0,
      ammo: this.rules.ammo,
      pumpkins: this.rules.pumpkins,
      score: 0
    };

    this.mobile = {
      left: false,
      right: false,
      jumpPressed: false,
      jumpHeld: false,
      shoot: false,
      attack: false,
      pumpkin: false
    };

    this.physics.world.setBounds(0, 0, WORLD_W, GAME_H + 180);
    this.cameras.main.setBounds(0, 0, WORLD_W, GAME_H);
    this.cameras.main.setBackgroundColor("#050508");

    this.createWorld();
    this.createGroups();
    this.createPlayer();
    this.createLevelObjects();
    this.createEnemies();
    this.createBoss();
    this.createHUD();
    this.createMobileButtons();

    this.keys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shoot: Phaser.Input.Keyboard.KeyCodes.Z,
      attack: Phaser.Input.Keyboard.KeyCodes.X,
      pumpkin: Phaser.Input.Keyboard.KeyCodes.C
    });

    this.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.Z,
      Phaser.Input.Keyboard.KeyCodes.X,
      Phaser.Input.Keyboard.KeyCodes.C
    ]);

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08, -120, 50);

    this.physics.add.collider(this.player, this.ground);
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.enemies, this.ground);
    this.physics.add.collider(this.enemies, this.platforms);

    this.physics.add.overlap(this.player, this.coins, this.collectCoin, null, this);
    this.physics.add.overlap(this.player, this.powerups, this.collectPumpkinPower, null, this);
    this.physics.add.overlap(this.player, this.ammoCrates, this.collectAmmo, null, this);
    this.physics.add.overlap(this.player, this.hazards, this.touchHazard, null, this);
    this.physics.add.overlap(this.player, this.healthPickups, this.collectHealth, null, this);

    this.physics.add.overlap(this.bullets, this.enemies, this.bulletHitsEnemy, null, this);
    this.physics.add.overlap(this.enemyBullets, this.player, this.enemyBulletHitsPlayer, null, this);
    this.physics.add.overlap(this.pumpkinShots, this.enemies, this.pumpkinHitsEnemy, null, this);
    this.physics.add.overlap(this.bullets, this.boss, this.bulletHitsBoss, null, this);
    this.physics.add.overlap(this.pumpkinShots, this.boss, this.pumpkinHitsBoss, null, this);
  }

  createWorld() {
    this.bg = this.add.tileSprite(0, 0, GAME_W, GAME_H, "background")
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-100);

    this.add.rectangle(WORLD_W / 2, 470, WORLD_W, 80, 0x08070d, 0.55)
      .setDepth(-20);

    this.ground = this.physics.add.staticGroup();
    const floor = this.ground.create(WORLD_W / 2, 467, "pixel");
    floor.setDisplaySize(WORLD_W, 70).setVisible(false).refreshBody();

    this.platforms = this.physics.add.staticGroup();

    const platformData = [
      [850, 335, 300],
      [1500, 292, 290],
      [2250, 345, 260],
      [3050, 302, 290],
      [3820, 265, 300],
      [4620, 338, 270],
      [5450, 300, 320],
      [6300, 265, 290],
      [7100, 345, 300],
      [7950, 308, 335],
      [8800, 274, 285],
      [9600, 346, 300],
      [10400, 306, 320],
      [11300, 268, 300],
      [12200, 340, 360],
      [13250, 300, 360]
    ];

    platformData.forEach(([x, y, w]) => this.makePlatform(x, y, w));
  }

  makePlatform(x, y, width) {
    const body = this.platforms.create(x, y, "pixel");
    body.setDisplaySize(width, 24).setVisible(false).refreshBody();

    this.add.image(x, y, "platformTexture")
      .setDepth(-4)
      .setDisplaySize(width, 28)
      .setAlpha(0.96);

    this.add.rectangle(x, y + 14, width, 4, 0xff7b1a, 0.45)
      .setDepth(-3);
  }

  createGroups() {
    this.bullets = this.physics.add.group({ allowGravity: false });
    this.enemyBullets = this.physics.add.group({ allowGravity: false });
    this.pumpkinShots = this.physics.add.group({ allowGravity: false });

    this.enemies = this.physics.add.group();
    this.coins = this.physics.add.staticGroup();
    this.powerups = this.physics.add.staticGroup();
    this.ammoCrates = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    this.healthPickups = this.physics.add.staticGroup();
  }

  createPlayer() {
    this.player = this.physics.add.sprite(140, 360, "playerStable");
    this.player.setDepth(20);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(38, 76);
    this.player.body.setOffset(16, 14);
    this.player.body.setMaxVelocity(320, 780);
    this.player.body.setDragX(1200);
  }

  createLevelObjects() {
    for (let x = 420; x < 13700; x += 430) {
      const y = 360 - ((Math.floor(x / 430) % 3) * 42);
      const coin = this.coins.create(x, y, "coin");
      coin.setDisplaySize(40, 40).refreshBody();
    }

    [900, 2350, 4050, 5750, 7600, 9600, 11450, 13000].forEach((x, i) => {
      const power = this.powerups.create(x, i % 2 === 0 ? 350 : 230, "pumpkinPower");
      power.setDisplaySize(64, 64).refreshBody();
    });

    [1800, 3600, 6200, 8350, 10800, 12600].forEach(x => {
      const crate = this.ammoCrates.create(x, 405, "ammoCrate");
      crate.setDisplaySize(58, 48).refreshBody();
    });

    const healthSpots = [
      [1550, 240],
      [3500, 390],
      [5750, 230],
      [8050, 390],
      [10350, 240],
      [12450, 390],
      [14050, 250]
    ];

    healthSpots.forEach(([x, y]) => {
      const heart = this.healthPickups.create(x, y, "heartPickup");
      heart.setDisplaySize(44, 44).refreshBody();
    });

    [1250, 3300, 5200, 7350, 9300, 11600].forEach(x => {
      const carBody = this.hazards.create(x, 408, "pixel");
      carBody.setDisplaySize(205, 58).setVisible(false).refreshBody();

      if (textureExists(this, "burningCar")) {
        this.add.image(x, 394, "burningCar")
          .setDisplaySize(245, 140)
          .setDepth(5);
      } else {
        this.add.rectangle(x, 405, 220, 55, 0x8a1c0d, 0.9).setDepth(5);
      }
    });

    [2300, 4550, 6700, 8900, 10350, 13700].forEach(x => {
      const sewerBody = this.hazards.create(x, 428, "pixel");
      sewerBody.setDisplaySize(128, 32).setVisible(false).refreshBody();

      if (textureExists(this, "sewerHole")) {
        this.add.image(x, 418, "sewerHole")
          .setDisplaySize(145, 88)
          .setDepth(5);
      } else {
        this.add.ellipse(x, 428, 135, 35, 0x1aff66, 0.75).setDepth(5);
      }
    });
  }

  createEnemies() {
    const positions = [
      720, 1250, 1900, 2600, 3200, 3850, 4500,
      5200, 5900, 6600, 7200, 7900, 8600, 9300,
      10000, 10650, 11300, 12100, 12800, 13600, 14300
    ];

    positions.forEach((x, index) => {
      const type = index % 3 === 0 ? "shooter" : index % 3 === 1 ? "melee" : "patrol";
      this.spawnGuard(x, type);
    });
  }

  spawnGuard(x, type) {
    const enemy = this.enemies.create(x, 360, "guardStable");
    enemy.setDepth(18);
    enemy.setCollideWorldBounds(false);
    enemy.body.setSize(38, 76);
    enemy.body.setOffset(16, 14);
    enemy.body.setMaxVelocity(190, 780);
    enemy.body.setDragX(700);

    enemy.dataRef = {
      type,
      hp: this.rules.enemyHp + (x > 9000 ? 1 : 0),
      alive: true,
      facing: -1,
      patrolMin: x - 180,
      patrolMax: x + 220,
      nextShot: 0,
      nextMelee: 0,
      hurtUntil: 0
    };
  }

  createBoss() {
    this.boss = this.physics.add.sprite(15100, 325, "bossStable");
    this.boss.setDepth(19);
    this.boss.setVisible(false);
    this.boss.body.setAllowGravity(false);
    this.boss.body.setSize(120, 190);
    this.boss.body.setOffset(30, 20);

    this.boss.dataRef = {
      hp: this.rules.bossHp,
      maxHp: this.rules.bossHp,
      active: false,
      alive: true,
      nextShot: 0,
      nextCharge: 0,
      hurtUntil: 0
    };
  }

  createHUD() {
    this.hudBg = this.add.rectangle(450, 28, 690, 48, 0x000000, 0.6)
      .setScrollFactor(0)
      .setDepth(1000);

    this.livesText = this.add.text(120, 18, "", {
      fontFamily: "Arial",
      fontSize: "20px",
      fontStyle: "bold",
      color: "#ffffff"
    }).setScrollFactor(0).setDepth(1001);

    this.infoText = this.add.text(310, 18, "", {
      fontFamily: "Arial",
      fontSize: "19px",
      fontStyle: "bold",
      color: "#ffffff"
    }).setScrollFactor(0).setDepth(1001);

    this.zoneText = this.add.text(710, 18, "", {
      fontFamily: "Arial",
      fontSize: "18px",
      fontStyle: "bold",
      color: "#ffd37a"
    }).setScrollFactor(0).setDepth(1001);

    this.progressBack = this.add.rectangle(450, 486, 620, 10, 0xffffff, 0.18)
      .setScrollFactor(0)
      .setDepth(1000);

    this.progressBar = this.add.rectangle(140, 486, 0, 10, 0xff9a2a, 0.95)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(1001);

    this.bossBack = this.add.rectangle(450, 72, 420, 14, 0xffffff, 0.18)
      .setScrollFactor(0)
      .setDepth(1000)
      .setVisible(false);

    this.bossBar = this.add.rectangle(240, 72, 420, 14, 0xff3333, 0.95)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(1001)
      .setVisible(false);

    this.bossLabel = this.add.text(450, 94, "JEFE: PAYASO MECÁNICO", {
      fontFamily: "Arial",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffb6b6"
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1001).setVisible(false);

    this.updateHUD();
  }

  createMobileButtons() {
    const activeTouches = {};

    const pointerKey = (pointer) => {
      return pointer.id ?? pointer.pointerId ?? pointer.identifier ?? 0;
    };

    const addBtn = (key, x, y, w, h, down, up, fallbackText) => {
      let btn;

      if (textureExists(this, key)) {
        btn = this.add.image(x, y, key).setDisplaySize(w, h);
      } else {
        btn = this.add.rectangle(x, y, w, h, 0x2a1a32, 0.75)
          .setStrokeStyle(2, 0xff7b1a);

        this.add.text(x, y, fallbackText, {
          fontFamily: "Arial",
          fontSize: "24px",
          fontStyle: "bold",
          color: "#ffffff"
        }).setOrigin(0.5).setScrollFactor(0).setDepth(1201);
      }

      const release = (pointer) => {
        const id = pointerKey(pointer);

        if (activeTouches[key] === id) {
          delete activeTouches[key];
          btn.setAlpha(0.78);
          if (up) up();
        }
      };

      btn.setScrollFactor(0)
        .setDepth(1200)
        .setAlpha(0.78)
        .setInteractive({ useHandCursor: true });

      btn.on("pointerdown", (pointer) => {
        AudioEngine.init();
        activeTouches[key] = pointerKey(pointer);
        btn.setAlpha(1);
        down();
      });

      btn.on("pointerup", release);
      btn.on("pointerupoutside", release);
      btn.on("pointercancel", release);

      btn.on("pointerout", () => {
        // No se apaga en pointerout para permitir multitouch real en celular.
      });
    };

    addBtn(
      "buttonLeft",
      80,
      398,
      92,
      92,
      () => this.mobile.left = true,
      () => this.mobile.left = false,
      "←"
    );

    addBtn(
      "buttonRight",
      185,
      398,
      92,
      92,
      () => this.mobile.right = true,
      () => this.mobile.right = false,
      "→"
    );

    addBtn(
      "buttonShoot",
      600,
      398,
      92,
      92,
      () => this.mobile.shoot = true,
      () => this.mobile.shoot = false,
      "Z"
    );

    addBtn(
      "buttonAttack",
      710,
      398,
      92,
      92,
      () => this.mobile.attack = true,
      () => this.mobile.attack = false,
      "X"
    );

    addBtn(
      "buttonJump",
      820,
      398,
      94,
      94,
      () => {
        this.mobile.jumpPressed = true;
        this.mobile.jumpHeld = true;
      },
      () => this.mobile.jumpHeld = false,
      "↑"
    );

    addBtn(
      "buttonPumpkin",
      820,
      292,
      92,
      92,
      () => this.mobile.pumpkin = true,
      () => this.mobile.pumpkin = false,
      "C"
    );
  }

  update(time) {
    if (this.state !== "playing") return;

    this.bg.tilePositionX = this.cameras.main.scrollX * 0.55;

    this.updatePlayer(time);
    this.updateEnemies(time);
    this.updateBoss(time);
    this.updateProjectiles(time);
    this.updateZones();
    this.updateHUD();

    if (this.stats.lives <= 0) {
      this.finish(false);
    }

    if (this.bossDead && this.player.x > 15650) {
      this.finish(true);
    }
  }

  updatePlayer(time) {
    const left = this.keys.left.isDown || this.keys.a.isDown || this.mobile.left;
    const right = this.keys.right.isDown || this.keys.d.isDown || this.mobile.right;

    const jumpDown =
      this.keys.up.isDown ||
      this.keys.w.isDown ||
      this.keys.space.isDown ||
      this.mobile.jumpHeld ||
      this.mobile.jumpPressed;

    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      this.mobile.jumpPressed;

    this.mobile.jumpPressed = false;

    const speed = 260;

    if (left && !right) {
      this.player.setVelocityX(-speed);
      this.player.setFlipX(true);
      this.facing = -1;
    } else if (right && !left) {
      this.player.setVelocityX(speed);
      this.player.setFlipX(false);
      this.facing = 1;
    } else {
      this.player.setVelocityX(0);
    }

    const onGround =
      this.player.body.blocked.down ||
      this.player.body.touching.down;

    if (onGround) {
      this.coyoteUntil = time + 150;
    }

    if (jumpPressed) {
      this.jumpBufferUntil = time + 160;
    }

    const canJump =
      time < this.jumpBufferUntil &&
      time < this.coyoteUntil &&
      time > this.jumpLockUntil;

    if (canJump) {
      this.player.setVelocityY(-560);
      this.jumpBufferUntil = 0;
      this.coyoteUntil = 0;
      this.jumpLockUntil = time + 190;
      AudioEngine.play("jump");
    }

    if (!jumpDown && this.player.body.velocity.y < -200) {
      this.player.setVelocityY(-200);
    }

    if (this.keys.shoot.isDown || this.mobile.shoot) {
      this.shootBullet(time);
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.attack) || this.mobile.attack) {
      this.knifeAttack(time);
      this.mobile.attack = false;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.pumpkin) || this.mobile.pumpkin) {
      this.launchPumpkin(time);
      this.mobile.pumpkin = false;
    }

    if (this.player.y > GAME_H + 120) {
      this.damagePlayer(1);
      this.player.setPosition(Math.max(120, this.player.x - 450), 350);
      this.player.setVelocity(0, 0);
    }
  }

  shootBullet(time) {
    if (time < this.lastShot + 170) return;

    this.lastShot = time;
    AudioEngine.play("shoot");

    const b = this.bullets.create(
      this.player.x + this.facing * 36,
      this.player.y - 18,
      "playerBullet"
    );

    b.setData("birth", time);
    b.setData("damage", 1);
    b.body.setVelocityX(this.facing * 640);
    b.body.setAllowGravity(false);
    b.setDepth(50);
  }

  knifeAttack(time) {
    if (time < this.lastKnife + 420) return;

    this.lastKnife = time;
    AudioEngine.play("knife");

    const hitBox = new Phaser.Geom.Rectangle(
      this.player.x + (this.facing > 0 ? 8 : -90),
      this.player.y - 48,
      88,
      78
    );

    this.enemies.children.each(enemy => {
      if (!enemy || !enemy.active) return;

      if (Phaser.Geom.Intersects.RectangleToRectangle(hitBox, enemy.getBounds())) {
        this.damageEnemy(enemy, 2);
      }
    });

    if (this.boss.dataRef.active && this.boss.dataRef.alive) {
      if (Phaser.Geom.Intersects.RectangleToRectangle(hitBox, this.boss.getBounds())) {
        this.damageBoss(2);
      }
    }

    const slash = this.add.arc(
      this.player.x + this.facing * 38,
      this.player.y - 24,
      44,
      -70,
      70,
      false,
      0xffffff,
      0
    ).setStrokeStyle(8, 0xffffff, 0.65).setDepth(70);

    slash.scaleX = this.facing;

    this.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: this.facing * 1.35,
      scaleY: 1.35,
      duration: 160,
      onComplete: () => slash.destroy()
    });
  }

  launchPumpkin(time) {
    if (time < this.lastPumpkin + 700) return;
    if (this.stats.pumpkins <= 0) return;

    this.lastPumpkin = time;
    this.stats.pumpkins--;
    AudioEngine.play("pumpkin");

    const texture = textureExists(this, "pumpkinProjectile") ? "pumpkinProjectile" : "enemyBullet";

    const p = this.pumpkinShots.create(
      this.player.x + this.facing * 38,
      this.player.y - 12,
      texture
    );

    p.setDisplaySize(60, 46);
    p.setFlipX(this.facing < 0);
    p.body.setAllowGravity(false);
    p.body.setVelocityX(this.facing * 430);
    p.setData("birth", time);
    p.setData("startX", this.player.x);
    p.setData("damage", 5);
    p.setDepth(51);
  }

  updateProjectiles(time) {
    this.bullets.children.each(b => {
      if (!b || !b.active) return;
      if (time - b.getData("birth") > 1400) b.destroy();
    });

    this.enemyBullets.children.each(b => {
      if (!b || !b.active) return;
      if (time - b.getData("birth") > 2400) b.destroy();
    });

    this.pumpkinShots.children.each(p => {
      if (!p || !p.active) return;

      const distance = Math.abs(p.x - p.getData("startX"));

      if (distance > 420 || time - p.getData("birth") > 1800) {
        this.explodePumpkin(p.x, p.y, 125, p.getData("damage") || 5);
        p.destroy();
      }
    });
  }

  updateEnemies(time) {
    this.enemies.children.each(enemy => {
      if (!enemy || !enemy.active) return;

      const data = enemy.dataRef;
      if (!data || !data.alive) return;

      const dist = Math.abs(this.player.x - enemy.x);
      data.facing = this.player.x < enemy.x ? -1 : 1;

      if (dist < 470) {
        if (data.type === "shooter" || this.zone >= 2) {
          enemy.setVelocityX(0);

          if (time > data.nextShot) {
            this.enemyShoot(enemy, time);
            data.nextShot = time + this.rules.enemyShootDelay + Phaser.Math.Between(-150, 350);
          }
        } else if (data.type === "melee" && dist < 95) {
          enemy.setVelocityX(0);

          if (time > data.nextMelee) {
            data.nextMelee = time + 1000;
            this.enemyMelee(enemy);
          }
        } else {
          enemy.setVelocityX(data.facing * this.rules.enemySpeed);
        }
      } else {
        if (enemy.x < data.patrolMin) data.facing = 1;
        if (enemy.x > data.patrolMax) data.facing = -1;
        enemy.setVelocityX(data.facing * this.rules.enemySpeed * 0.62);
      }

      enemy.setFlipX(data.facing < 0);

      if (time < data.hurtUntil) {
        enemy.setAlpha(0.55);
      } else {
        enemy.setAlpha(1);
      }
    });
  }

  enemyShoot(enemy, time) {
    const data = enemy.dataRef;

    const b = this.enemyBullets.create(enemy.x + data.facing * 36, enemy.y - 12, "enemyBullet");
    b.setData("birth", time);
    b.body.setAllowGravity(false);
    b.body.setVelocityX(data.facing * 320);
    b.setDepth(49);
  }

  enemyMelee(enemy) {
    const data = enemy.dataRef;

    const hitBox = new Phaser.Geom.Rectangle(
      enemy.x + (data.facing > 0 ? 0 : -72),
      enemy.y - 42,
      88,
      78
    );

    if (Phaser.Geom.Intersects.RectangleToRectangle(hitBox, this.player.getBounds())) {
      this.damagePlayer(1);
    }
  }

  updateBoss(time) {
    if (!this.bossActivated && this.player.x > 14300) {
      this.bossActivated = true;
      this.boss.dataRef.active = true;
      this.boss.setVisible(true);
      this.bossBack.setVisible(true);
      this.bossBar.setVisible(true);
      this.bossLabel.setVisible(true);
      this.cameras.main.shake(450, 0.006);
      this.flashText("JEFE FINAL", 0xff3333, 1600);
    }

    const data = this.boss.dataRef;

    if (!data.active || !data.alive) return;

    if (time < data.hurtUntil) {
      this.boss.setAlpha(0.55);
    } else {
      this.boss.setAlpha(1);
    }

    if (time > data.nextShot) {
      this.bossShoot(time);
      data.nextShot = time + 1350;
    }

    const dist = Math.abs(this.player.x - this.boss.x);

    if (dist < 120 && time > data.nextCharge) {
      this.damagePlayer(1);
      data.nextCharge = time + 900;
    }
  }

  bossShoot(time) {
    [-1, 0, 1].forEach(offset => {
      const b = this.enemyBullets.create(this.boss.x - 85, this.boss.y - 45 + offset * 26, "enemyBullet");
      b.setDisplaySize(20, 20);
      b.setData("birth", time);
      b.body.setAllowGravity(false);
      b.body.setVelocity(-360, offset * 70);
      b.setDepth(49);
    });
  }

  collectCoin(player, coin) {
    coin.destroy();
    this.stats.coins++;
    this.stats.score += 100;
  }

  collectPumpkinPower(player, power) {
    power.destroy();
    this.stats.pumpkins += 2;
    this.stats.score += 150;
    this.flashText("+2 CALABAZAS", 0x55ff66);
  }

  collectAmmo(player, crate) {
    crate.destroy();
    this.stats.score += 200;
    this.flashText("+200 PUNTOS", 0xffd34d);
  }

  collectHealth(player, heart) {
    heart.destroy();

    const maxLives = this.rules.lives;

    if (this.stats.lives < maxLives) {
      this.stats.lives += 1;
      this.flashText("+1 VIDA", 0x66ff99);
    } else {
      this.stats.score += 300;
      this.flashText("+300 PUNTOS", 0xffd34d);
    }

    AudioEngine.play("heal");
  }

  touchHazard() {
    if (this.time.now < this.hurtUntil) return;
    this.damagePlayer(1);
  }

  enemyBulletHitsPlayer(player, bullet) {
    bullet.destroy();
    this.damagePlayer(1);
  }

  bulletHitsEnemy(bullet, enemy) {
    if (!enemy || !enemy.active) return;

    bullet.destroy();
    this.damageEnemy(enemy, bullet.getData("damage") || 1);
  }

  bulletHitsBoss(bullet) {
    const data = this.boss.dataRef;

    if (!data.active || !data.alive) return;

    bullet.destroy();
    this.damageBoss(1);
  }

  pumpkinHitsEnemy(pumpkin, enemy) {
    this.explodePumpkin(pumpkin.x, pumpkin.y, 130, pumpkin.getData("damage") || 5);
    pumpkin.destroy();
  }

  pumpkinHitsBoss(pumpkin) {
    this.explodePumpkin(pumpkin.x, pumpkin.y, 140, pumpkin.getData("damage") || 5);
    pumpkin.destroy();
  }

  explodePumpkin(x, y, radius, damage) {
    this.spawnExplosion(x, y, 1);
    this.cameras.main.shake(180, 0.004);

    this.enemies.children.each(enemy => {
      if (!enemy || !enemy.active) return;

      const d = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y);

      if (d <= radius) {
        this.damageEnemy(enemy, damage);
      }
    });

    const bossData = this.boss.dataRef;

    if (bossData.active && bossData.alive) {
      const d = Phaser.Math.Distance.Between(x, y, this.boss.x, this.boss.y);

      if (d <= radius + 80) {
        this.damageBoss(damage);
      }
    }
  }

  damagePlayer(amount) {
    if (this.time.now < this.hurtUntil) return;

    this.stats.lives -= amount;
    AudioEngine.play("hurt");

    this.hurtUntil = this.time.now + 1000;
    this.player.setVelocity(-this.facing * 180, -260);
    this.cameras.main.shake(170, 0.004);

    this.tweens.add({
      targets: this.player,
      alpha: 0.35,
      yoyo: true,
      repeat: 5,
      duration: 80,
      onComplete: () => this.player.setAlpha(1)
    });
  }

  damageEnemy(enemy, amount) {
    if (!enemy || !enemy.active) return;

    const data = enemy.dataRef;
    data.hp -= amount;
    data.hurtUntil = this.time.now + 240;

    AudioEngine.play("enemyHit");
    this.spawnHit(enemy.x, enemy.y - 25);

    if (data.hp <= 0) {
      const x = enemy.x;
      const y = enemy.y;

      data.alive = false;
      enemy.destroy();

      AudioEngine.play("enemyDeath");

      this.stats.score += 250;
      this.spawnExplosion(x, y - 30, 0.75);
    }
  }

  damageBoss(amount) {
    const data = this.boss.dataRef;

    if (!data.active || !data.alive) return;

    data.hp -= amount;
    data.hurtUntil = this.time.now + 280;
    AudioEngine.play("enemyHit");

    this.spawnHit(this.boss.x - 50, this.boss.y - 85);

    if (data.hp <= 0) {
      data.alive = false;
      this.bossDead = true;
      this.boss.body.enable = false;

      AudioEngine.play("enemyDeath");

      this.spawnExplosion(this.boss.x, this.boss.y - 50, 1.7);
      this.cameras.main.shake(900, 0.012);

      this.tweens.add({
        targets: this.boss,
        angle: 90,
        alpha: 0.75,
        y: this.boss.y + 75,
        duration: 900
      });

      this.stats.score += 3000;
      this.flashText("JEFE DERROTADO - AVANZA A LA SALIDA", 0x66ff99, 2200);
    }
  }

  spawnExplosion(x, y, scale = 1) {
    const circle = this.add.circle(x, y, 25, 0xff7b00, 0.9)
      .setDepth(90);

    this.tweens.add({
      targets: circle,
      radius: 85 * scale,
      alpha: 0,
      duration: 280,
      onComplete: () => circle.destroy()
    });

    for (let i = 0; i < 22; i++) {
      const p = this.add.circle(x, y, Phaser.Math.Between(3, 7), 0xffd34d, 0.9)
        .setDepth(91);

      this.tweens.add({
        targets: p,
        x: x + Phaser.Math.Between(-90, 90) * scale,
        y: y + Phaser.Math.Between(-80, 60) * scale,
        alpha: 0,
        duration: Phaser.Math.Between(260, 480),
        onComplete: () => p.destroy()
      });
    }
  }

  spawnHit(x, y) {
    for (let i = 0; i < 8; i++) {
      const p = this.add.circle(x, y, Phaser.Math.Between(2, 5), 0xff3b1f, 0.8)
        .setDepth(80);

      this.tweens.add({
        targets: p,
        x: x + Phaser.Math.Between(-34, 34),
        y: y + Phaser.Math.Between(-36, 18),
        alpha: 0,
        duration: 260,
        onComplete: () => p.destroy()
      });
    }
  }

  updateZones() {
    const x = this.player.x;
    let newZone = 1;

    if (x > 4300) newZone = 2;
    if (x > 8800) newZone = 3;
    if (x > 14300) newZone = 4;

    if (newZone !== this.zone) {
      this.zone = newZone;
      this.flashText(this.zone === 4 ? "ZONA FINAL: JEFE" : `ZONA ${this.zone}`, 0xffd34d, 1400);
    }
  }

  updateHUD() {
    this.livesText.setText("❤".repeat(Math.max(0, this.stats.lives)) + `  ${this.rules.label}`);
    this.infoText.setText(`🪙 ${this.stats.coins}   BALAS ∞   🎃 ${this.stats.pumpkins}   PTS ${this.stats.score}`);

    const zoneLabel = this.zone === 4 ? "JEFE FINAL" : `ZONA ${this.zone}/3`;
    this.zoneText.setText(zoneLabel);

    const progress = Phaser.Math.Clamp(this.player.x / WORLD_W, 0, 1);
    this.progressBar.width = 620 * progress;

    const bossData = this.boss.dataRef;

    if (bossData.active && bossData.alive) {
      this.bossBack.setVisible(true);
      this.bossBar.setVisible(true);
      this.bossLabel.setVisible(true);
      this.bossBar.width = 420 * Phaser.Math.Clamp(bossData.hp / bossData.maxHp, 0, 1);
    } else if (this.bossDead) {
      this.bossBack.setVisible(false);
      this.bossBar.setVisible(false);
      this.bossLabel.setVisible(false);
    }
  }

  flashText(message, color = 0xffffff, duration = 900) {
    const text = this.add.text(GAME_W / 2, 145, message, {
      fontFamily: "Arial",
      fontSize: "26px",
      fontStyle: "bold",
      color: "#ffffff",
      stroke: "#000000",
      strokeThickness: 6
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1400);

    text.setTint(color);

    this.tweens.add({
      targets: text,
      y: 115,
      alpha: 0,
      duration,
      onComplete: () => text.destroy()
    });
  }

  finish(win) {
    this.state = win ? "win" : "gameover";

    AudioEngine.stopMusic();
    AudioEngine.play(win ? "win" : "playerDeath");

    this.scene.start(win ? "WinScene" : "GameOverScene", {
      score: this.stats.score,
      coins: this.stats.coins,
      difficulty: this.rules.label
    });
  }
}

class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOverScene");
  }

  create(data) {
    this.add.tileSprite(0, 0, GAME_W, GAME_H, "background")
      .setOrigin(0, 0)
      .setAlpha(0.9);

    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.74)
      .setOrigin(0, 0);

    this.add.text(GAME_W / 2, 130, "GAME OVER", {
      fontFamily: "Arial",
      fontSize: "58px",
      fontStyle: "bold",
      color: "#ff3d2e",
      stroke: "#000000",
      strokeThickness: 8
    }).setOrigin(0.5);

    this.add.text(GAME_W / 2, 205, `Puntaje: ${data.score || 0}   Monedas: ${data.coins || 0}`, {
      fontFamily: "Arial",
      fontSize: "24px",
      color: "#ffffff"
    }).setOrigin(0.5);

    this.add.text(GAME_W / 2, 270, "Presiona ENTER o toca el botón para volver al inicio", {
      fontFamily: "Arial",
      fontSize: "20px",
      color: "#ffd37a"
    }).setOrigin(0.5);

    createMenuButton(this, GAME_W / 2, 350, 290, 58, "VOLVER AL INICIO", () => {
      this.scene.start("MenuScene");
    });

    this.input.keyboard.once("keydown-ENTER", () => {
      this.scene.start("MenuScene");
    });
  }
}

class WinScene extends Phaser.Scene {
  constructor() {
    super("WinScene");
  }

  create(data) {
    this.add.tileSprite(0, 0, GAME_W, GAME_H, "background")
      .setOrigin(0, 0)
      .setAlpha(0.9);

    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.68)
      .setOrigin(0, 0);

    this.add.text(GAME_W / 2, 120, "¡MISIÓN COMPLETADA!", {
      fontFamily: "Arial",
      fontSize: "50px",
      fontStyle: "bold",
      color: "#65ff9f",
      stroke: "#000000",
      strokeThickness: 8
    }).setOrigin(0.5);

    this.add.text(GAME_W / 2, 190, "Derrotaste al jefe y escapaste de la ciudad Halloween.", {
      fontFamily: "Arial",
      fontSize: "22px",
      color: "#ffffff"
    }).setOrigin(0.5);

    this.add.text(GAME_W / 2, 245, `Puntaje: ${data.score || 0}   Monedas: ${data.coins || 0}   Dificultad: ${data.difficulty || ""}`, {
      fontFamily: "Arial",
      fontSize: "22px",
      color: "#ffd37a"
    }).setOrigin(0.5);

    this.add.text(GAME_W / 2, 305, "Presiona ENTER o toca el botón para jugar otra vez", {
      fontFamily: "Arial",
      fontSize: "20px",
      color: "#ffffff"
    }).setOrigin(0.5);

    createMenuButton(this, GAME_W / 2, 380, 290, 58, "VOLVER AL INICIO", () => {
      this.scene.start("MenuScene");
    });

    this.input.keyboard.once("keydown-ENTER", () => {
      this.scene.start("MenuScene");
    });
  }
}

const config = {
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_W,
  height: GAME_H,
  backgroundColor: "#050508",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  input: {
    activePointers: 6
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 980 },
      debug: false
    }
  },
  scene: [
    BootScene,
    MenuScene,
    GameScene,
    GameOverScene,
    WinScene
  ]
};

new Phaser.Game(config);