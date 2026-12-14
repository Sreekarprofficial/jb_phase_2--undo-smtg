import Phaser from 'phaser';
import './style.css';
import TownScene from './scenes/TownScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#ccece4',
  antialias: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720,
  },
  scene: [TownScene],
};

new Phaser.Game(config);

const intro = document.getElementById('intro-screen');
document.getElementById('start-game')?.addEventListener('click', () => {
  intro?.classList.add('is-hidden');
  intro?.setAttribute('aria-hidden', 'true');
  document.getElementById('app')?.classList.remove('intro-open');
});
