export type GameState = 'TITLE' | 'PLAYING' | 'PAUSED';

export class TitleScreenManager {
  private state: GameState = 'TITLE';
  private overlayEl: HTMLElement | null = null;
  private hudEl: HTMLElement | null = null;
  private onLaunchCallback?: () => void;
  private onOpenControlsCallback?: () => void;

  constructor(onLaunch?: () => void, onOpenControls?: () => void) {
    this.onLaunchCallback = onLaunch;
    this.onOpenControlsCallback = onOpenControls;
    if (typeof document !== 'undefined') {
      this.initDOM();
    }
  }

  public initDOM(): void {
    if (typeof document === 'undefined') return;

    this.overlayEl = document.getElementById('title-screen-overlay');
    this.hudEl = document.getElementById('hud');

    const launchBtn = document.getElementById('title-launch-btn');
    const controlsBtn = document.getElementById('title-controls-btn');

    launchBtn?.addEventListener('click', () => {
      this.launch();
    });

    controlsBtn?.addEventListener('click', () => {
      if (this.onOpenControlsCallback) {
        this.onOpenControlsCallback();
      }
    });

    // Pressing Space or Enter on Title Screen also launches
    window.addEventListener('keydown', (e) => {
      if (this.state === 'TITLE' && (e.code === 'Enter' || e.code === 'Space')) {
        // Prevent launching if a modal like controls/manual is open
        const tutorialModal = document.getElementById('tutorial-modal');
        if (tutorialModal && !tutorialModal.classList.contains('hidden')) {
          return;
        }
        e.preventDefault();
        this.launch();
      }
    });

    // Ensure HUD is hidden initially when in TITLE state
    if (this.state === 'TITLE' && this.hudEl) {
      this.hudEl.classList.add('hidden');
    }
  }

  public getState(): GameState {
    return this.state;
  }

  public isTitleActive(): boolean {
    return this.state === 'TITLE';
  }

  public launch(): void {
    if (this.state !== 'TITLE') return;
    this.state = 'PLAYING';

    if (this.overlayEl) {
      this.overlayEl.classList.add('hidden');
    }
    if (this.hudEl) {
      this.hudEl.classList.remove('hidden');
    }

    if (this.onLaunchCallback) {
      this.onLaunchCallback();
    }
  }

  public returnToTitle(): void {
    this.state = 'TITLE';

    if (this.overlayEl) {
      this.overlayEl.classList.remove('hidden');
    }
    if (this.hudEl) {
      this.hudEl.classList.add('hidden');
    }
  }
}
