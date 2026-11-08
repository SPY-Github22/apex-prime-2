import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GuidedFlightManager, FLIGHT_TRIAL_STEPS } from './guided_flight';

describe('GuidedFlightManager & Interactive Flight Trials', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  });

  it('defines 4 intuitive micro-trial steps for new pilots', () => {
    expect(FLIGHT_TRIAL_STEPS.length).toBe(4);
    expect(FLIGHT_TRIAL_STEPS[0].badge).toContain('PROPULSION');
    expect(FLIGHT_TRIAL_STEPS[1].badge).toContain('STEERING');
    expect(FLIGHT_TRIAL_STEPS[2].badge).toContain('DOCKING');
    expect(FLIGHT_TRIAL_STEPS[3].badge).toContain('MINING');
  });

  it('progresses smoothly through all 4 steps upon detecting player actions', () => {
    const onComplete = vi.fn();
    const manager = new GuidedFlightManager(onComplete);

    expect(manager.getCurrentStep()).toBe(1);
    expect(manager.isCompleted()).toBe(false);

    // Step 1: Throttle for 2.2 seconds
    manager.update(1.0, { throttle: 1.0, yaw: 0 }, false, false);
    manager.update(1.2, { throttle: 1.0, yaw: 0 }, false, false);
    expect(manager.getCurrentStep()).toBe(2);
    expect(onComplete).toHaveBeenCalledWith(1);

    // Step 2: Steer for 1.8 seconds
    manager.update(1.0, { throttle: 0, yaw: 0.8 }, false, false);
    manager.update(0.9, { throttle: 0, yaw: 0.8 }, false, false);
    expect(manager.getCurrentStep()).toBe(3);
    expect(onComplete).toHaveBeenCalledWith(2);

    // Step 3: Docking transition
    manager.update(0.1, { throttle: 0, yaw: 0 }, true, false);
    expect(manager.getCurrentStep()).toBe(4);
    expect(onComplete).toHaveBeenCalledWith(3);

    // Step 4: Fire laser
    manager.update(0.1, { throttle: 0, yaw: 0 }, false, true);
    expect(manager.isCompleted()).toBe(true);
  });

  it('allows immediate skip/completeAll', () => {
    const manager = new GuidedFlightManager();
    expect(manager.isCompleted()).toBe(false);

    manager.completeAll();
    expect(manager.isCompleted()).toBe(true);
  });
});
