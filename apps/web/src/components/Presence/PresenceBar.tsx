import React from 'react';
import { useAppSelector } from '../../hooks/use-store';
import { getNameLetters, getUserColor } from '../../utils/color';
import { TRACK_NEON_COLORS, BG_SURFACE, BORDER, WHITE } from '../../constants/colors';

export const PresenceBar: React.FC = () => {
  const onlineUsers = useAppSelector((s) => Object.values(s.presence.onlineUsers));
  const currentUser = useAppSelector((s) => s.auth.user);

  if (onlineUsers.length === 0 && !currentUser) return null;

  const myColor = currentUser ? getUserColor(currentUser.sub, TRACK_NEON_COLORS) : TRACK_NEON_COLORS[0];

  const myInitials = currentUser ? getNameLetters(currentUser.displayName ?? currentUser.email) : '??';

  return (
    <div className="flex items-center -space-x-2" title="Collaborators viewing this song">
      {/* Current user (you) - highlighted with ring + glow */}
      {currentUser && (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 z-10"
          style={{
            background: myColor,
            border: `2.5px solid ${WHITE}`,
            boxShadow: `0 0 14px ${myColor}, 0 0 4px ${myColor}`,
          }}
          title={`${currentUser.displayName ?? currentUser.email} (you)`}
        >
          {myInitials}
        </div>
      )}

      {/* Other collaborators */}
      {onlineUsers.slice(0, 5).map((user) => (
        <div
          key={user.userId}
          className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
          style={{
            background: getUserColor(user.userId, TRACK_NEON_COLORS),
            border: `2px solid ${BG_SURFACE}`,
            boxShadow: `0 0 10px ${user.color}66`,
          }}
          title={user.email ? `${user.displayName} (${user.email})` : user.displayName}
        >
          {getNameLetters(user.displayName)}
        </div>
      ))}

      {onlineUsers.length > 5 && (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-ama-muted shrink-0"
          style={{ background: BORDER, border: `2px solid ${BG_SURFACE}` }}
        >
          +{onlineUsers.length - 5}
        </div>
      )}
    </div>
  );
};
