// Serve index.html over HTTP so Phaser can load the files in assets/.
const config = {
    type: Phaser.AUTO,
    parent: 'game',
    width: 960,
    height: 540,
    backgroundColor: '#5e9ddb',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [SplashScene, GameScene],
    render: { antialias: true },
    input: { keyboard: true },
    callbacks: {
        preBoot(game) {
            game.ui = new GameUI(game);
        },
        postBoot: observeViewport
    }
};

const game = new Phaser.Game(config);
window.santaGame = game;

function observeViewport(game) {
    // ResizeObserver fires immediately; Phaser must have a canvas first.
    const observer = new ResizeObserver(() => {
        game.scale.getParentBounds();
        game.scale.refresh();
    });
    observer.observe(document.querySelector('#game'));
    game.events.once(Phaser.Core.Events.DESTROY, () => observer.disconnect());
}
