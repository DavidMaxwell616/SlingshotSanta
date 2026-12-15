class SplashScene extends Phaser.Scene {
  constructor() { super('SplashScene'); }
  init() { this.ui = this.game.ui; }
  preload() {
    this.load.setPath('assets/');
    // Rasterize vectors at double resolution for crisp rendering on larger screens.
    for (const key of ['splash', 'splash-foreground', 'splash-burst', 'splash-subtitle', 'splash-start']) this.load.svg(key, key + '.svg', { scale: 2 });
    this.load.svg('ho-ho-ho', 'ho-ho-ho.svg', { scale: 4 });
    this.load.svg('splash-title', 'title.svg', { scale: 2 });
  }
  create() {
    this.starting = false;
    this.cameras.main.setBackgroundColor('#a90015');
    // Original intro artwork, composed to match the supplied video without cropping.
    const scale = 540 / 385;
    const art = this.add.container((960 - 676 * scale) / 2, 0).setScale(scale);
    art.add(this.add.image(0, 0, 'splash').setOrigin(0).setScale(.5));
    this.burst = this.add.image(222.75, 152.85, 'splash-burst').setOrigin(265.8 / 531.65, 213.1 / 426.25).setScale(.5);
    art.add(this.burst);
    // Keep rotating rays inside the blue panel and behind Santa and the mountains.
    const burstClip = this.make.graphics({ x: 0, y: 0, add: false });
    burstClip.fillStyle(0xffffff).fillRoundedRect(art.x + 42 * scale, scale, 593 * scale, 383 * scale, 10 * scale);
    const burstMask = burstClip.createGeometryMask();
    this.burst.setMask(burstMask);
    this.tweens.add({ targets: this.burst, angle: 360, duration: 24000, ease: 'Linear', repeat: -1 });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.burst.clearMask(); burstMask.destroy(); burstClip.destroy(); });
    art.add(this.add.image(0, 0, 'splash-foreground').setOrigin(0).setScale(.5));
    art.add(this.add.image(-12.5, -2.5, 'splash-title').setOrigin(0).setScale(.5));
    art.add(this.add.image(435.45, 24.85, 'ho-ho-ho').setOrigin(0).setScale(.25));
    const subtitle = this.add.image(130, 250, 'splash-subtitle').setOrigin(0).setScale(.5);
    art.add(subtitle);
    subtitle.setCrop(0, 0, 0, subtitle.height);
    this.tweens.addCounter({ from: 0, to: subtitle.width, delay: 300, duration: 1200, onUpdate: tween => subtitle.setCrop(0, 0, tween.getValue(), subtitle.height) });
    this.startButton = this.add.image(338, 379, 'splash-start').setOrigin(.5, 1).setScale(.5).setAlpha(0);
    art.add(this.startButton);
    this.tweens.add({ targets: this.startButton, alpha: 1, delay: 3500, duration: 250 });
    this.startButton.setInteractive({ useHandCursor: true }).on('pointerover', () => this.startButton.setTint(0xffe58c)).on('pointerout', () => this.startButton.clearTint());
    for (let i = 0; i < 6; i++) {
      const flake = this.add.graphics().lineStyle(1, 0xffffff, .9);
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
        flake.lineBetween(0, 0, c * 9, s * 9);
        for (const side of [-1, 1]) flake.lineBetween(c * 5, s * 5, c * 3 - Math.sin(a) * side * 3, s * 3 + Math.cos(a) * side * 3);
      }
      flake.setPosition(70 + i * 92, -20 - i * 65); art.add(flake);
      this.tweens.add({ targets: flake, y: 410, x: flake.x + 35, angle: 120, duration: 6500 + i * 350, delay: i * 500, repeat: -1 });
    }
    this.ui.setStatus('Click, tap, or press Space to start the game.');
    this.ui.bindScene(this, 'Start game', () => this.startGame());
    this.input.on('pointerdown', () => this.startGame());
    this.input.keyboard.on('keydown-SPACE', e => { e.preventDefault(); if (!e.repeat) this.startGame(); });
    this.input.keyboard.on('keydown-ENTER', () => this.startGame());
  }
  startGame() {
    if (this.starting) return;
    this.starting = true;
    this.scene.start('GameScene');
  }
}
