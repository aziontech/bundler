import { describe, it, expect } from '@jest/globals';
import { isLateEventOfRebuild, LATE_EVENT_WINDOW_MS } from './rebuild-guard';

const finishedAt = 1_000_000;

describe('isLateEventOfRebuild', () => {
  it('takes a file written during the rebuild and reported right after it as a late event', () => {
    expect(
      isLateEventOfRebuild({
        now: finishedAt + 900,
        rebuildFinishedAt: finishedAt,
        modifiedAt: finishedAt - 400,
      }),
    ).toBe(true);
  });

  it('takes a file the build deleted as a late event', () => {
    expect(
      isLateEventOfRebuild({
        now: finishedAt + 900,
        rebuildFinishedAt: finishedAt,
        modifiedAt: null,
      }),
    ).toBe(true);
  });

  it('keeps a file modified after the rebuild finished: it is a new change', () => {
    expect(
      isLateEventOfRebuild({
        now: finishedAt + 900,
        rebuildFinishedAt: finishedAt,
        modifiedAt: finishedAt + 500,
      }),
    ).toBe(false);
  });

  it('keeps every change reported after the window, whatever its modification time', () => {
    const now = finishedAt + LATE_EVENT_WINDOW_MS + 1;
    // e.g. a file moved into the project keeps the modification time it had
    expect(
      isLateEventOfRebuild({ now, rebuildFinishedAt: finishedAt, modifiedAt: finishedAt - 60_000 }),
    ).toBe(false);
    expect(isLateEventOfRebuild({ now, rebuildFinishedAt: finishedAt, modifiedAt: null })).toBe(
      false,
    );
  });

  it('keeps every change while no build has finished', () => {
    expect(isLateEventOfRebuild({ now: finishedAt, rebuildFinishedAt: 0, modifiedAt: null })).toBe(
      false,
    );
  });
});
