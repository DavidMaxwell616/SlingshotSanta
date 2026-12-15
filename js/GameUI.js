// Shared page controls and persistent score. Scenes own their gameplay and input.
class GameUI {
    constructor(game) {
        this.game = game;
        this.status = document.querySelector('#status');
        this.bestLabel = document.querySelector('#best');
        this.restartButton = document.querySelector('#restart');
        this.soundButton = document.querySelector('#sound');
        this.best = 0;
        try {
            const stored = Number(localStorage.getItem('santa-best'));
            if (Number.isFinite(stored)) this.best = Math.max(0, stored);
        } catch {}
        this.showBest();
        this.muted = false;
        game.sound.mute = this.muted;
        this.soundButton.onclick = () => this.toggleSound();
        this.showSound();
        game.events.once(Phaser.Core.Events.DESTROY, () => {
            this.restartButton.onclick = null;
            this.soundButton.onclick = null;
        });
    }

    bindScene(scene, label, action) {
        this.restartButton.textContent = label;
        this.restartButton.onclick = action;
        const toggleSound = () => this.toggleSound();
        scene.input.keyboard.on('keydown-M', toggleSound);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            scene.input.keyboard.off('keydown-M', toggleSound);
            if (this.restartButton.onclick === action) this.restartButton.onclick = null;
        });
    }

    setStatus(message) {
        this.status.textContent = message;
    }

    showBest() {
        this.bestLabel.innerHTML = `${this.best.toFixed(1)} <small>m</small>`;
    }

    recordDistance(distance) {
        if (!Number.isFinite(distance) || distance <= this.best) return false;
        this.best = distance;
        this.showBest();
        try {
            localStorage.setItem('santa-best', String(this.best));
        } catch {}
        return true;
    }

    toggleSound() {
        // AudioParam values can lag while the browser's audio context is suspended.
        this.muted = !this.muted;
        this.game.sound.mute = this.muted;
        this.showSound();
    }

    showSound() {
        const muted = this.muted;
        this.soundButton.textContent = muted ? 'Sound off' : 'Sound on';
        this.soundButton.setAttribute('aria-pressed', String(!muted));
    }
}
