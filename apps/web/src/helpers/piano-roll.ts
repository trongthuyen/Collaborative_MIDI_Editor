import { NOTE_COLOR_DEFAULT, NOTE_COLORS, TRACK_COUNT } from '../shared';
import type { INote } from '../shared';

export function snapToGrid(time: number, gridSize: number): number {
  return Math.round(time / gridSize) * gridSize;
}

export function clampTrack(track: number): number {
  return Math.max(1, Math.min(8, Math.floor(track)));
}

export function getTrackColor(track: number): string {
  return NOTE_COLORS[track - 1] ?? NOTE_COLOR_DEFAULT;
}

export function isNoteVisible(
  noteTime: number,
  noteTrack: number,
  viewportTop: number,
  viewportBottom: number,
  viewportLeft: number,
  viewportRight: number,
): boolean {
  return (
    noteTime >= viewportTop && noteTime <= viewportBottom && noteTrack >= viewportLeft && noteTrack <= viewportRight
  );
}

export type PianoRollSpatialIndex = {
  byTrack: ReadonlyArray<readonly INote[]>;
};

export function buildSpatialIndex(notes: readonly INote[]): PianoRollSpatialIndex {
  const byTrack: INote[][] = Array.from({ length: TRACK_COUNT }, () => []);
  for (const note of notes) {
    const bucket = byTrack[note.track - 1];
    if (bucket) bucket.push(note);
  }
  for (const bucket of byTrack) {
    bucket.sort((a, b) => Number(a.time) - Number(b.time));
  }
  return { byTrack };
}

function lowerBound(bucket: readonly INote[], targetTime: number): number {
  let lo = 0;
  let hi = bucket.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (Number(bucket[mid].time) < targetTime) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function queryVisibleNotesForTrack(
  index: PianoRollSpatialIndex,
  track: number,
  viewportTop: number,
  viewportBottom: number,
): readonly INote[] {
  const bucket = index.byTrack[track - 1];
  if (!bucket || bucket.length === 0) return [];
  const startIdx = lowerBound(bucket, viewportTop);
  const result: INote[] = [];
  for (let i = startIdx; i < bucket.length; i++) {
    const time = Number(bucket[i].time);
    if (time > viewportBottom) break;
    result.push(bucket[i]);
  }
  return result;
}

export function queryVisibleNotes(
  index: PianoRollSpatialIndex,
  viewportTop: number,
  viewportBottom: number,
  trackFrom: number,
  trackTo: number,
): readonly INote[] {
  const result: INote[] = [];
  for (let track = trackFrom; track <= trackTo; track++) {
    result.push(...queryVisibleNotesForTrack(index, track, viewportTop, viewportBottom));
  }
  return result;
}

export function findNearestNote(
  index: PianoRollSpatialIndex,
  track: number,
  time: number,
  timeToleranceSeconds: number,
): INote | undefined {
  const bucket = index.byTrack[track - 1];
  if (!bucket || bucket.length === 0) return undefined;
  const startIdx = lowerBound(bucket, time - timeToleranceSeconds);
  let nearest: INote | undefined;
  let nearestDistance = Infinity;
  for (let i = startIdx; i < bucket.length; i++) {
    const noteTime = Number(bucket[i].time);
    if (noteTime > time + timeToleranceSeconds) break;
    const distance = Math.abs(noteTime - time);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = bucket[i];
    }
  }
  return nearest;
}
