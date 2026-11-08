export interface FlightTrialStep {
  index: number;
  badge: string;
  instruction: string;
  hint: string;
}

export const FLIGHT_TRIAL_STEPS: FlightTrialStep[] = [
  {
    index: 1,
    badge: 'TRIAL 1/4 // PROPULSION',
    instruction: 'Hold [W] to throttle forward into deep space',
    hint: 'Notice your forward speed increasing on the speedometer'
  },
  {
    index: 2,
    badge: 'TRIAL 2/4 // STEERING',
    instruction: 'Use [A] and [D] to turn your starship left and right',
    hint: 'Your flight computer automatically rolls into turns'
  },
  {
    index: 3,
    badge: 'TRIAL 3/4 // DOCKING',
    instruction: 'Fly towards Starbase Horizon-9 ahead and press [E] to dock',
    hint: 'The glowing green tractor beacon will safely capture your ship'
  },
  {
    index: 4,
    badge: 'TRIAL 4/4 // MINING',
    instruction: 'Target a rust asteroid and click [LMB] to mine credits',
    hint: 'Mining asteroids yields valuable titanium for ship upgrades'
  }
];

export class GuidedFlightManager {
  private currentStep = 1;
  private isDone = false;
  private throttleTime = 0;
  private steerTime = 0;
  private bannerEl: HTMLElement | null = null;
  private badgeEl: HTMLElement | null = null;
  private textEl: HTMLElement | null = null;
  private hintEl: HTMLElement | null = null;
  private onStepCompletedCallback?: (step: number) => void;
  public static readonly STORAGE_KEY = 'apex_flight_trial_done';

  constructor(onStepCompleted?: (step: number) => void) {
    this.onStepCompletedCallback = onStepCompleted;
    if (typeof document !== 'undefined') {
      this.initDOM();
    }
  }

  public initDOM(): void {
    if (typeof document === 'undefined') return;

    this.bannerEl = document.getElementById('flight-trial-banner');
    this.badgeEl = document.getElementById('trial-badge');
    this.textEl = document.getElementById('trial-instruction');
    this.hintEl = document.getElementById('trial-hint');

    const skipBtn = document.getElementById('trial-skip-btn');
    skipBtn?.addEventListener('click', () => {
      this.completeAll();
    });

    if (this.shouldShow()) {
      this.render();
      if (this.bannerEl) this.bannerEl.classList.remove('hidden');
    } else {
      this.isDone = true;
      if (this.bannerEl) this.bannerEl.classList.add('hidden');
    }
  }

  public shouldShow(): boolean {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(GuidedFlightManager.STORAGE_KEY) !== 'true';
    }
    return !this.isDone;
  }

  public getCurrentStep(): number {
    return this.currentStep;
  }

  public isCompleted(): boolean {
    return this.isDone;
  }

  public update(dt: number, input: { throttle: number; yaw: number }, isDockedOrDocking: boolean, didFireLaser: boolean): void {
    if (this.isDone) return;

    // Step 1: Throttle forward
    if (this.currentStep === 1) {
      if (input.throttle > 0.5) {
        this.throttleTime += dt;
        if (this.throttleTime >= 2.0) {
          this.advanceStep();
        }
      }
    }
    // Step 2: Steer left / right
    else if (this.currentStep === 2) {
      if (Math.abs(input.yaw) > 0.3) {
        this.steerTime += dt;
        if (this.steerTime >= 1.6) {
          this.advanceStep();
        }
      }
    }
    // Step 3: Dock at Starbase Horizon-9
    else if (this.currentStep === 3) {
      if (isDockedOrDocking) {
        this.advanceStep();
      }
    }
    // Step 4: Fire laser / mine
    else if (this.currentStep === 4) {
      if (didFireLaser) {
        this.completeAll();
      }
    }
  }

  public advanceStep(): void {
    if (this.isDone) return;

    if (this.onStepCompletedCallback) {
      this.onStepCompletedCallback(this.currentStep);
    }

    if (this.currentStep < FLIGHT_TRIAL_STEPS.length) {
      this.currentStep++;
      this.render();
    } else {
      this.completeAll();
    }
  }

  public completeAll(): void {
    this.isDone = true;
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(GuidedFlightManager.STORAGE_KEY, 'true');
    }
    if (this.bannerEl) {
      this.bannerEl.classList.add('hidden');
    }
  }

  public render(): void {
    if (typeof document === 'undefined' || this.isDone) return;

    const step = FLIGHT_TRIAL_STEPS[this.currentStep - 1];
    if (!step) return;

    if (this.badgeEl) this.badgeEl.innerText = step.badge;
    if (this.textEl) this.textEl.innerText = step.instruction;
    if (this.hintEl) this.hintEl.innerText = step.hint;
  }
}
