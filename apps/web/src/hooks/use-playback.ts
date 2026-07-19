import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from './use-store';
import { play, pause, stop, tick, seekTo, seekBy } from '../store/playback.slice';
import { PlaybackStatus, SeekDirection } from '../enums';
import { PLAYBACK_SPEED_SECONDS_PER_SECOND, PLAYBACK_TICK_MS } from '../constants/playback';
import { playNotePreview, unlockAudio } from '../helpers/audio';
import type { INote } from '../shared';
import type { JumpSeconds } from '../types';

export function usePlayback(notes: readonly INote[]) {
  const dispatch = useAppDispatch();
  const status = useAppSelector((s) => s.playback.status);
  const currentTimeSeconds = useAppSelector((s) => s.playback.currentTimeSeconds);
  const lastTickTimeRef = useRef(currentTimeSeconds);

  useEffect(() => {
    if (status !== PlaybackStatus.PLAYING) return;

    const intervalId = window.setInterval(() => {
      dispatch(tick((PLAYBACK_TICK_MS / 1000) * PLAYBACK_SPEED_SECONDS_PER_SECOND));
    }, PLAYBACK_TICK_MS);

    return () => window.clearInterval(intervalId);
  }, [status, dispatch]);

  useEffect(() => {
    if (status !== PlaybackStatus.PLAYING) {
      lastTickTimeRef.current = currentTimeSeconds;
      return;
    }
    const from = lastTickTimeRef.current;
    const to = currentTimeSeconds;
    for (const note of notes) {
      const noteTime = Number(note.time);
      if (noteTime > from && noteTime <= to) {
        playNotePreview(note.track);
      }
    }
    lastTickTimeRef.current = currentTimeSeconds;
  }, [currentTimeSeconds, status, notes]);

  const handlePlay = () => {
    unlockAudio();
    dispatch(play());
  };
  const handlePause = () => dispatch(pause());
  const handleStop = () => dispatch(stop());
  const handleSeekTo = (time: number) => dispatch(seekTo(time));
  const handleJump = (direction: SeekDirection, amountSeconds: JumpSeconds) => {
    const delta = direction === SeekDirection.FORWARD ? amountSeconds : -amountSeconds;
    dispatch(seekBy(delta));
  };

  return {
    status,
    currentTimeSeconds,
    play: handlePlay,
    pause: handlePause,
    stop: handleStop,
    seekTo: handleSeekTo,
    jump: handleJump,
  };
}
