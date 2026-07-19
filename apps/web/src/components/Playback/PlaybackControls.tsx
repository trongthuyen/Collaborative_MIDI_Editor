import React from 'react';
import { useAppSelector } from '../../hooks/use-store';
import { usePlayback } from '../../hooks/use-playback';
import { PlaybackStatus, SeekDirection } from '../../enums';
import { JUMP_SECONDS_OPTIONS } from '../../constants/playback';
import { formatPlaybackTime } from '../../helpers/format';
import { NOTE_TIME_MAX } from '../../shared';
import { cn } from '../../utils/class-names';
import { PURPLE, GRADIENT_DANGER, GRADIENT_PLAY, BORDER_CYAN, SHADOW_PURPLE_BTN } from '../../constants/colors';

export const PlaybackControls: React.FC = () => {
  const currentSong = useAppSelector((s) => s.song.currentSong);
  const notes = useAppSelector((s) => (currentSong ? (s.note.notesBySong[currentSong.songId] ?? []) : []));
  const { status, currentTimeSeconds, play, pause, seekTo, jump } = usePlayback(notes);

  if (!currentSong) return null;

  const isPlaying = status === PlaybackStatus.PLAYING;

  return (
    <div
      className="h-10 md:h-11 flex items-center px-2 md:px-5 gap-1 md:gap-3 shrink-0 relative"
      style={{
        background: 'linear-gradient(180deg, rgba(14,14,36,0.98) 0%, rgba(10,10,30,0.99) 100%)',
        borderTop: `1px solid ${BORDER_CYAN}`,
      }}
    >
      {JUMP_SECONDS_OPTIONS.slice()
        .reverse()
        .map((amount) => (
          <button
            key={`back-${amount}`}
            type="button"
            className={`text-xs font-semibold text-ama-muted hover:text-ama-cyan px-1.5 md:px-2.5 py-1 md:py-1.5 rounded-lg hover:bg-ama-cyan/10 transition-all duration-200 active:scale-90 ${amount === 5 || amount === 10 ? 'hidden sm:block' : ''}`}
            onClick={() => jump(SeekDirection.BACKWARD, amount)}
          >
            -{amount}s
          </button>
        ))}

      <button
        type="button"
        className={cn(
          'px-3 md:px-5 py-1 md:py-1.5 text-xs md:text-sm font-bold rounded-xl text-white transition-all duration-200 active:scale-95',
        )}
        style={{
          background: isPlaying ? GRADIENT_DANGER : GRADIENT_PLAY,
          boxShadow: SHADOW_PURPLE_BTN,
        }}
        onClick={isPlaying ? pause : play}
      >
        {isPlaying ? 'Pause' : 'Play'}
      </button>

      {JUMP_SECONDS_OPTIONS.map((amount) => (
        <button
          key={`fwd-${amount}`}
          type="button"
          className={`text-xs font-semibold text-ama-muted hover:text-ama-cyan px-1.5 md:px-2.5 py-1 md:py-1.5 rounded-lg hover:bg-ama-cyan/10 transition-all duration-200 active:scale-90 ${amount === 5 || amount === 10 ? 'hidden sm:block' : ''}`}
          onClick={() => jump(SeekDirection.FORWARD, amount)}
        >
          +{amount}s
        </button>
      ))}

      <div className="h-5 w-px bg-ama-border/50" />

      <input
        type="range"
        min={0}
        max={NOTE_TIME_MAX}
        step={0.1}
        value={currentTimeSeconds}
        onChange={(e) => seekTo(Number(e.target.value))}
        className="flex-1"
        style={{ accentColor: PURPLE }}
      />

      <span className="text-[10px] md:text-xs text-ama-muted font-mono w-20 md:w-28 text-right">
        {formatPlaybackTime(currentTimeSeconds)} / {formatPlaybackTime(NOTE_TIME_MAX)}
      </span>
    </div>
  );
};
