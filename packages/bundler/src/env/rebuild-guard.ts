/**
 * How long after a rebuild the watcher may still report changes that the rebuild itself made.
 * chokidar reads a changed directory at most once per second, so the files a framework build writes
 * (e.g. `astro build` refilling dist/) can be reported after the rebuild has already finished.
 */
export const LATE_EVENT_WINDOW_MS = 2000;

interface LateEventInput {
  /** Current time, in ms. */
  now: number;
  /** When the last build of the dev server finished, in ms. 0 if none finished yet. */
  rebuildFinishedAt: number;
  /** Last modification of the changed path, in ms, or null when the path no longer exists. */
  modifiedAt: number | null;
}

/**
 * Whether a change reported by the watcher was made by the last rebuild and only reported late.
 *
 * Such a change must not start a new rebuild: the framework build would write the same files again
 * and the dev server would rebuild forever. A path modified after the rebuild finished is a new change.
 * A path that no longer exists has no modification time, so inside the window it is taken as a
 * temporary file of the build.
 */
export const isLateEventOfRebuild = ({
  now,
  rebuildFinishedAt,
  modifiedAt,
}: LateEventInput): boolean => {
  if (!rebuildFinishedAt) return false;
  if (now - rebuildFinishedAt > LATE_EVENT_WINDOW_MS) return false;
  return modifiedAt === null || modifiedAt <= rebuildFinishedAt;
};
