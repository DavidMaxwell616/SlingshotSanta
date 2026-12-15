class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }
  init() { this.ui = this.game.ui; }
  preload() {
    this.load.setPath('assets/');
    this.load.once('filecomplete-json-sprite-config', (key, type, sprites) => {
      for (const [name, config] of Object.entries(sprites)) this.load.spritesheet(name, name + '.png', config);
    });
    this.load.json('sprite-config', 'sprites.json');
    this.load.svg('mountains', 'mountains.svg');
    this.load.svg('reindeer', 'reindeer.svg', { scale: 2 });
    this.load.audio('launch', 'launch.wav');
    this.load.audio('impact', 'impact.wav');
  }
  create() {
    const sky = this.textures.createCanvas('sky', 960, 540); const ctx = sky.context;
    const gradient = ctx.createLinearGradient(0, 0, 0, 540); gradient.addColorStop(0, '#164cad'); gradient.addColorStop(1, '#bceaff'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, 960, 540); sky.refresh();
    this.add.image(480, 270, 'sky').setScrollFactor(0);
    this.mountains = [];
    for (let i = 0; i < 5; i++)this.mountains.push(this.add.image(i * 500, 405, 'mountains').setOrigin(0, 1).setScrollFactor(0).setAlpha(.8));
    this.terrain = this.add.graphics();
    this.bestMarker = this.add.image(0, 0, 'reindeer').setOrigin(.5, 1);
    this.bestMarker.setScale(80 / this.bestMarker.height);
    this.bestMarkerLabel = this.add.text(0, 0, '', { fontFamily: 'Arial', fontSize: 12, fontStyle: 'bold', color: '#ffffff', backgroundColor: '#164cad', padding: { x: 6, y: 3 } }).setOrigin(.5, 1).setShadow(2, 2, '#000000', 2, false, true);
    this.arm = this.add.image(0, 0, 'arm').setOrigin(.98, .92);
    this.rider = this.add.image(0, 0, 'rider').setOrigin(.57, .72);
    this.elves = [this.add.sprite(0, 0, 'elf'), this.add.sprite(0, 0, 'elf')];
    this.cart = this.add.sprite(0, 0, 'cart').setOrigin(.5, 1);
    this.santa = this.add.sprite(0, 0, 'santa').setOrigin(.5, .76);
    this.flakes = Array.from({ length: 40 }, () => this.add.circle(Phaser.Math.Between(0, 960), Phaser.Math.Between(30, 530), Phaser.Math.FloatBetween(1, 2.5), 0xffffff, .55).setScrollFactor(0));
    const label = (x, y, text, size, color = '#fff') => this.add.text(x, y, text, { fontFamily: 'Arial', fontSize: size, fontStyle: 'bold', color }).setScrollFactor(0).setShadow(2, 2, '#000000', 2, false, true);
    label(28, 23, 'LAUNCH DISTANCE', 12, '#d7eaff');
    this.score = label(28, 43, '000.0 m', 30);
    label(932, 23, 'TOP DISTANCE', 12, '#d7eaff').setOrigin(1, 0);
    this.bestScore = label(932, 43, this.ui.best.toFixed(1) + ' m', 30, '#ffcb68').setOrigin(1, 0);
    this.hint = label(480, 115, 'CLICK TO GET ROLLING', 20).setOrigin(.5);
    this.powerBg = this.add.rectangle(480, 482, 240, 9, 0x0b3255, .45).setScrollFactor(0);
    this.power = this.add.rectangle(360, 482, 0, 9, 0xffcb68).setOrigin(0, .5).setScrollFactor(0);
    this.powerLabel = label(480, 502, 'HOLD TO CHARGE · RELEASE TO FLY', 10).setOrigin(.5);
    this.input.on('pointerdown', () => this.press()); this.input.on('pointerup', () => this.release()); this.input.on('pointerupoutside', () => this.release());
    this.input.keyboard.on('keydown-SPACE', e => { e.preventDefault(); if (!e.repeat) this.press(); });
    this.input.keyboard.on('keyup-SPACE', () => this.release());
    this.input.keyboard.on('keydown-R', () => this.reset());
    this.game.events.on('blur', this.release, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off('blur', this.release, this));
    this.ui.bindScene(this, 'Throw again', () => this.reset());
    this.reset();
  }
  reset() { this.state = 'ready'; this.cartX = -500; this.cartSpeed = 8; this.charge = 0; this.tick = 0; this.accumulator = 0; this.flight = null; this.cartFall = null; this.elfFalls = []; this.cameraX = -820; this.cameraY = 0; this.score.setText('000.0 m'); this.hint.setText('CLICK TO GET ROLLING'); this.ui.setStatus('Ready for takeoff. Click the game to start rolling.'); this.renderWorld(); }
  press() {
    if (this.state === 'ready') { this.state = 'rolling'; this.hint.setText('PRESS & HOLD TO BUILD POWER'); this.ui.setStatus('The elves are rolling. Press and hold to tension the catapult.'); }
    else if (this.state === 'rolling') { this.state = 'charging'; this.hint.setText('RELEASE BEFORE THE CATAPULT BREAKS!'); this.ui.setStatus('Building power! Release before the bar fills.'); }
    else if (this.state === 'done') this.reset();
  }
  release() { if (this.state !== 'charging') return; this.flight = new Flight(this.cartX + 20, Math.max(2, this.charge)); this.state = 'flight'; this.hint.setText(''); this.ui.setStatus('Santa is airborne. Clear the ravine!'); this.sound.play('launch', { volume: .4 }); }
  finish(message) {
    this.state = 'done';
    this.hint.setText(message + '\nCLICK OR PRESS R TO RETRY').setLineSpacing(10);
    this.ui.setStatus(message);
    if (this.ui.recordDistance(this.flight?.distance)) this.bestScore.setText(this.ui.best.toFixed(1) + ' m');
  }
  step() {
    this.tick++;
    if (this.state === 'rolling' || this.state === 'charging') {
      // Accelerate on the fixed physics tick, independent of rendering frame rate.
      this.cartSpeed = Math.min(18, this.cartSpeed + .08);
      this.cartX += this.cartSpeed;
      if (this.cartX > RAVINE.left) {
        const fallingBody = (x, y, vx, vy) => {
          const body = new Flight(x, 0);
          Object.assign(body, { y, vx, vy, angle: 0, spin: 0, state: 'falling' });
          return body;
        };
        this.cartFall = fallingBody(this.cartX, 250, this.cartSpeed * .7, 1);
        this.elfFalls = [
          fallingBody(this.cartX - 68, 250, this.cartSpeed * .45, -4),
          fallingBody(this.cartX - 13, 250, this.cartSpeed * .9, -7)
        ];
        this.flight = fallingBody(this.cartX + 20, 165, this.cartSpeed, -8);
        this.cartFall.spin = 9;
        this.elfFalls[0].spin = -16;
        this.elfFalls[1].spin = 20;
        this.state = 'cart-falling';
        this.hint.setText('TOO LATE!');
        this.ui.setStatus('The whole catapult is falling into the ravine!');
      }
      else if (this.state === 'charging') { this.charge += 2; if (this.charge > 82) this.finish('SNAP! TOO MUCH POWER.'); }
    }
    if (this.state === 'cart-falling') {
      const bodies = [this.cartFall, ...this.elfFalls, this.flight];
      let landedThisStep = false;
      for (const body of bodies) {
        const wasFalling = body.state === 'falling';
        body.step();
        if (wasFalling && body.state === 'done') landedThisStep = true;
        body.angle = body.state === 'falling' ? body.angle + body.spin : (body === this.cartFall ? 90 : 0);
      }
      if (landedThisStep) this.sound.play('impact', { volume: .4 });
      this.cartX = this.cartFall.x;
      if (bodies.every(body => body.state === 'done')) {
        this.finish('INTO THE RAVINE!');
      }
    }
    if (this.state === 'flight') {
      const oldBounce = this.flight.bounces;
      const oldState = this.flight.state;
      this.flight.step();
      const landed = (oldState === 'flying' || oldState === 'falling') && (this.flight.state === 'sliding' || this.flight.state === 'done');
      if (this.flight.bounces > oldBounce || landed) this.sound.play('impact', { volume: .4 });
      this.score.setText(this.flight.distance.toFixed(1).padStart(5, '0') + ' m');
      if (this.flight.state === 'done') this.finish(this.flight.y > 500 ? 'INTO THE RAVINE!' : this.flight.distance > 0 ? `SPECIAL DELIVERY! ${this.flight.distance.toFixed(1)} m` : 'SHORT OF THE GAP!');
    }
  }
  renderWorld() {
    const f = this.flight;
    const cartY = this.cartFall ? this.cartFall.y : 250;
    this.cameraX = f ? f.x - 320 : this.cartX - 320;
    this.cameraY = Math.max(0, (f ? f.y : cartY) - 280);
    const px = x => x - this.cameraX, py = y => y + 150 - this.cameraY;
    // Follow camera travel more closely so the cart's acceleration is visible in the background.
    const mountainOffset = ((this.cameraX * .45) % 500 + 500) % 500;
    for (let i = 0; i < 5; i++)this.mountains[i].x = i * 500 - mountainOffset - 500;
    const g = this.terrain;
    g.clear();
    const left = -100, right = this.scale.width + 100, bottom = this.scale.height + 100;
    // One snow treatment for every solid surface, extending to the viewport edge.
    const drawGround = (start, end, height) => {
      const x1 = Math.max(left, start), x2 = Math.min(right, end), y = py(height);
      if (x2 <= x1 || y >= bottom) return;
      g.fillStyle(0xeafaff);
      g.fillRect(x1, y, x2 - x1, bottom - y);
      g.lineStyle(3, 0xffffff);
      g.lineBetween(x1, y, x2, y);
    };
    // The ravine keeps its depth shading; its floor uses the same snow as the banks.
    g.fillStyle(0x619ec5);
    g.fillRect(px(RAVINE.left), py(250), RAVINE.right - RAVINE.left, 785);
    drawGround(left, px(RAVINE.left), 250);
    drawGround(px(RAVINE.right), right, 250);
    drawGround(px(RAVINE.left), px(RAVINE.right), 1035);
    // Scores measure metres beyond the far edge of the ravine (10 world units per metre).
    const bestX = px(RAVINE.right + this.ui.best * 10);
    this.bestMarker.setPosition(bestX, py(250)).setVisible(this.ui.best > 0);
    this.bestMarkerLabel.setPosition(bestX, py(250) - 86).setText('BEST ' + this.ui.best.toFixed(1) + ' m').setVisible(this.ui.best > 0);
    const cartAngle = this.cartFall ? this.cartFall.angle : 0;
    const cartLanded = this.cartFall?.state === 'done';
    this.cart.setPosition(px(this.cartX), py(cartY) - (cartLanded ? this.cart.width / 2 : 0)).setAngle(cartAngle).setFrame(this.state === 'rolling' || this.state === 'charging' ? this.tick % 4 : 0);
    const angle = 45 - this.charge;
    // Rotate the arm's attachment point with the cart so the catapult stays together.
    const cartRad = Phaser.Math.DegToRad(cartAngle);
    this.arm.setPosition(this.cart.x + 22 * Math.cos(cartRad) + 40 * Math.sin(cartRad), this.cart.y + 22 * Math.sin(cartRad) - 40 * Math.cos(cartRad)).setAngle((f ? 60 : angle) + cartAngle);
    // Anchor Santa's back inside the bucket in the arm's local coordinates.
    // Rotate that anchor with the arm so he stays nestled in it while charging.
    const rad = Phaser.Math.DegToRad(angle);
    const bucketX = 44 - this.arm.width * this.arm.originX, bucketY = 20 - this.arm.height * this.arm.originY;
    this.rider.setPosition(this.arm.x + bucketX * Math.cos(rad) - bucketY * Math.sin(rad), this.arm.y + bucketX * Math.sin(rad) + bucketY * Math.cos(rad)).setAngle(angle - 20).setVisible(!f);
    this.elves.forEach((elf, i) => {
      const fall = this.elfFalls[i];
      const landed = fall?.state === 'done';
      const running = this.state === 'rolling' || this.state === 'charging' || fall?.state === 'falling';
      elf.setPosition(px(fall ? fall.x : this.cartX - 68 + i * 55), py(fall ? fall.y : cartY) - elf.height / 2);
      elf.setFrame(landed ? 4 : running ? this.tick % 4 : 0);
      elf.setAngle(fall ? fall.angle : 0);
    });
    this.santa.setVisible(!!f);
    if (f) {
      const landed = f.state === 'sliding' || f.state === 'done';
      // The resting sprite is drawn at -25 degrees; level it with the ground.
      this.santa.setPosition(px(f.x), py(f.y)).setFrame(landed ? 21 : 1 + this.tick % 20).setAngle(landed ? 25 : 0);
    }
    this.power.width = 240 * Math.min(1, this.charge / 82); this.power.fillColor = this.charge > 68 ? 0xff6655 : 0xffcb68;
    const charging = this.state === 'charging'; this.power.setVisible(charging); this.powerBg.setVisible(charging); this.powerLabel.setVisible(charging);
  }
  update(time, delta) { this.accumulator += Math.min(delta, 120); while (this.accumulator >= 1000 / FPS) { this.step(); this.accumulator -= 1000 / FPS; } this.renderWorld(); for (const flake of this.flakes) { flake.y = (flake.y + delta * .025) % 540; } }
}
