import { describe, it, expect, vi } from 'vitest';
import { TitleScreenManager } from './title_screen';

describe('TitleScreenManager & Game Lifecycle', () => {
  it('initializes in TITLE state with title active', () => {
    const manager = new TitleScreenManager();
    expect(manager.getState()).toBe('TITLE');
    expect(manager.isTitleActive()).toBe(true);
  });

  it('transitions from TITLE to PLAYING upon launch and executes callback', () => {
    const onLaunch = vi.fn();
    const manager = new TitleScreenManager(onLaunch);

    expect(manager.getState()).toBe('TITLE');
    manager.launch();

    expect(manager.getState()).toBe('PLAYING');
    expect(manager.isTitleActive()).toBe(false);
    expect(onLaunch).toHaveBeenCalledTimes(1);

    // Subsequent launch calls while already playing should be no-ops
    manager.launch();
    expect(onLaunch).toHaveBeenCalledTimes(1);
  });

  it('allows returning to TITLE state', () => {
    const manager = new TitleScreenManager();
    manager.launch();
    expect(manager.getState()).toBe('PLAYING');

    manager.returnToTitle();
    expect(manager.getState()).toBe('TITLE');
    expect(manager.isTitleActive()).toBe(true);
  });

  it('handles simulated DOM elements without crashing', () => {
    const mockOverlay: any = {
      classList: {
        add: vi.fn(),
        remove: vi.fn()
      }
    };
    const mockHud: any = {
      classList: {
        add: vi.fn(),
        remove: vi.fn()
      }
    };

    const manager = new TitleScreenManager();
    (manager as any).overlayEl = mockOverlay;
    (manager as any).hudEl = mockHud;

    manager.launch();
    expect(mockOverlay.classList.add).toHaveBeenCalledWith('hidden');
    expect(mockHud.classList.remove).toHaveBeenCalledWith('hidden');

    manager.returnToTitle();
    expect(mockOverlay.classList.remove).toHaveBeenCalledWith('hidden');
    expect(mockHud.classList.add).toHaveBeenCalledWith('hidden');
  });
});
