import React, { useRef, useEffect, useCallback, useState, useMemo, useImperativeHandle, forwardRef } from 'react';
import { useAppSelector, useAppDispatch } from '../../hooks/use-store';
import { selectNote, updateNoteThunk } from '../../store/note.slice';
import { setZoomLevel } from '../../store/ui.slice';
import {
  NOTE_RADIUS,
  TIME_UNIT_HEIGHT,
  MIN_TRACK_WIDTH,
  TRACK_WIDTH,
  HEADER_HEIGHT,
  LABEL_WIDTH,
  PLAYHEAD_HEIGHT,
  MIN_ZOOM,
  MAX_ZOOM,
} from '../../constants/piano-roll';
import {
  TRACK_NEON_COLORS,
  TRACK_SURFACE_COLORS,
  BG_SURFACE,
  BG_DEEP,
  BG_DARK,
  CYAN,
  GREEN,
  PURPLE,
  WHITE,
  GRADIENT_CANVAS_BG,
  TEXT_MUTED,
  rgbaPurple,
  rgbaWhite,
} from '../../constants/colors';
import {
  snapToGrid,
  clampTrack,
  isNoteVisible,
  buildSpatialIndex,
  queryVisibleNotes,
  findNearestNote,
} from '../../helpers/piano-roll';
import { NOTE_TIME_MAX, TRACK_COUNT } from '../../shared';
import type { ICursorPosition } from '../../interfaces';

export interface PianoRollHandle {
  scrollToNote: (noteId: string) => void;
}

interface PianoRollProps {
  onAddNoteRequest: (track: number, time: number) => void;
  onMoveNoteRequest: (noteId: string, track: number, time: number) => void;
  onCursorMove?: (track: number, time: number) => void;
  playheadTimeSeconds: number;
  collaboratorCursors: readonly ICursorPosition[];
}

interface Sparkle {
  x: number;
  y: number;
  r: number;
  opacity: number;
  speed: number;
  phase: number;
}

const generateSparkles = (w: number, h: number, count: number): Sparkle[] => {
  const sparkles: Sparkle[] = [];
  for (let i = 0; i < count; i++) {
    sparkles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2 + 0.5,
      opacity: Math.random() * 0.6 + 0.1,
      speed: Math.random() * 0.02 + 0.005,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return sparkles;
};

export const PianoRoll = forwardRef<PianoRollHandle, PianoRollProps>(function PianoRoll(
  { onAddNoteRequest, onMoveNoteRequest, onCursorMove, playheadTimeSeconds, collaboratorCursors },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dispatch = useAppDispatch();
  const notes = useAppSelector((s) => {
    const songId = s.song.currentSong?.songId;
    return songId ? (s.note.notesBySong[songId] ?? []) : [];
  });
  const selectedNoteId = useAppSelector((s) => s.note.selectedNoteId);
  const snapToGridEnabled = useAppSelector((s) => s.ui.snapToGrid);
  const gridSize = useAppSelector((s) => s.ui.gridSize);
  const zoomLevel = useAppSelector((s) => s.ui.zoomLevel);
  const viewMode = useAppSelector((s) => s.ui.viewMode);
  const onlineUsers = useAppSelector((s) => s.presence.onlineUsers);
  const spatialIndex = useMemo(() => buildSpatialIndex(notes), [notes]);
  const [viewport, setViewport] = useState({ top: 0, left: 0 });
  const [dragging, setDragging] = useState<{ noteId: string } | null>(null);
  const [hoveredNote, setHoveredNote] = useState<string | null>(null);
  const [inlineEdit, setInlineEdit] = useState<{ noteId: string; title: string; x: number; y: number } | null>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const dragTargetRef = useRef<{ track: number; time: number } | null>(null);
  const dragOriginRef = useRef<{ track: number; time: number } | null>(null);
  const justDroppedRef = useRef(false);
  const [trackWidth, setTrackWidth] = useState(MIN_TRACK_WIDTH);

  const sparklesRef = useRef<Sparkle[]>([]);
  const animFrameRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const playheadRef = useRef<number>(playheadTimeSeconds);
  const cursorsRef = useRef<readonly ICursorPosition[]>(collaboratorCursors);

  useEffect(() => {
    playheadRef.current = playheadTimeSeconds;
  }, [playheadTimeSeconds]);
  useEffect(() => {
    cursorsRef.current = collaboratorCursors;
  }, [collaboratorCursors]);

  const zoomRef2 = useRef(zoomLevel);
  zoomRef2.current = zoomLevel;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const z = zoomRef2.current;
    const playheadCanvasY = HEADER_HEIGHT + playheadTimeSeconds * TIME_UNIT_HEIGHT * z - el.scrollTop;
    const viewH = el.clientHeight;
    const centerY = viewH * 0.5;

    // Scroll if the playhead is outside a comfortable band around center.
    const band = 40; // px tolerance before scrolling
    if (playheadCanvasY < centerY - band || playheadCanvasY > centerY + band) {
      const targetScrollTop = el.scrollTop + playheadCanvasY - centerY;
      el.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
    }
  }, [playheadTimeSeconds]);

  const canvasWidth = LABEL_WIDTH + TRACK_COUNT * trackWidth;
  const canvasHeight = HEADER_HEIGHT + NOTE_TIME_MAX * TIME_UNIT_HEIGHT * zoomLevel;

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const container = containerRef.current;
    if (!container) return;

    const dpr = window.devicePixelRatio || 1;
    const w = container.clientWidth;
    const h = container.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const pxPerSec = TIME_UNIT_HEIGHT * zoomLevel;
    const visibleTop = Math.max(0, (viewport.top - HEADER_HEIGHT) / pxPerSec);
    const visibleBottom = (viewport.top - HEADER_HEIGHT + h) / pxPerSec;
    const visibleLeft = Math.max(1, Math.floor((viewport.left - LABEL_WIDTH) / trackWidth) + 1);
    const visibleRight = Math.min(8, Math.ceil((viewport.left - LABEL_WIDTH + w) / trackWidth));

    if (sparklesRef.current.length === 0) {
      sparklesRef.current = generateSparkles(w, h, 60);
    }

    const t = timeRef.current;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, BG_SURFACE);
    bgGrad.addColorStop(0.5, BG_DEEP);
    bgGrad.addColorStop(1, BG_DARK);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    for (let trk = 1; trk <= TRACK_COUNT; trk++) {
      const x = LABEL_WIDTH + (trk - 1) * trackWidth - viewport.left;
      if (x + trackWidth < 0 || x > w) continue;
      ctx.fillStyle = TRACK_SURFACE_COLORS[trk - 1];
      ctx.fillRect(x, HEADER_HEIGHT - (viewport.top % (TIME_UNIT_HEIGHT * zoomLevel)), trackWidth, h);
    }

    for (let trackLine = 0; trackLine <= TRACK_COUNT; trackLine++) {
      const x = LABEL_WIDTH + trackLine * trackWidth - viewport.left;
      if (x < 0 || x > w) continue;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      if (trackLine === 0 || trackLine === TRACK_COUNT) {
        ctx.strokeStyle = rgbaPurple(0.25);
        ctx.lineWidth = 1.5;
        ctx.shadowColor = rgbaPurple(0.4);
        ctx.shadowBlur = 4;
      } else {
        ctx.strokeStyle = rgbaWhite(0.04);
        ctx.lineWidth = 0.5;
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    const timeStep = gridSize >= 10 ? 10 : gridSize >= 5 ? 5 : gridSize >= 1 ? 1 : 0.5;
    for (let time = Math.floor(visibleTop / timeStep) * timeStep; time <= visibleBottom; time += timeStep) {
      const y = HEADER_HEIGHT + time * TIME_UNIT_HEIGHT * zoomLevel - viewport.top;
      if (y < HEADER_HEIGHT || y > h) continue;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      if (time % 10 === 0) {
        ctx.strokeStyle = rgbaPurple(0.15);
        ctx.lineWidth = 1;
      } else if (time % 5 === 0) {
        ctx.strokeStyle = rgbaWhite(0.05);
        ctx.lineWidth = 0.5;
      } else {
        ctx.strokeStyle = rgbaWhite(0.02);
        ctx.lineWidth = 0.5;
        ctx.setLineDash([4, 8]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const headerGrad = ctx.createLinearGradient(0, 0, 0, HEADER_HEIGHT);
    headerGrad.addColorStop(0, 'rgba(14,14,36,0.98)');
    headerGrad.addColorStop(1, 'rgba(14,14,36,0.85)');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, w, HEADER_HEIGHT);

    ctx.beginPath();
    ctx.moveTo(0, HEADER_HEIGHT);
    ctx.lineTo(w, HEADER_HEIGHT);
    ctx.strokeStyle = rgbaPurple(0.3);
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, w, HEADER_HEIGHT);

    ctx.beginPath();
    ctx.moveTo(0, HEADER_HEIGHT);
    ctx.lineTo(w, HEADER_HEIGHT);
    ctx.strokeStyle = rgbaPurple(0.3);
    ctx.lineWidth = 1.5;
    ctx.shadowColor = rgbaPurple(0.5);
    ctx.shadowBlur = 6;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.font = '600 12px Quicksand, Poppins, sans-serif';
    for (let trk = 1; trk <= TRACK_COUNT; trk++) {
      const x = LABEL_WIDTH + (trk - 0.5) * trackWidth - viewport.left;
      if (x < 0 || x > w) continue;
      const text = `Track ${trk}`;
      const tw = ctx.measureText(text).width;
      const px = x - tw / 2 - 6;
      ctx.fillStyle = TRACK_SURFACE_COLORS[trk - 1];
      ctx.beginPath();
      ctx.roundRect(px, 8, tw + 12, 24, 8);
      ctx.fill();
      ctx.strokeStyle = TRACK_NEON_COLORS[trk - 1] + '44';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = TRACK_NEON_COLORS[trk - 1];
      ctx.shadowColor = TRACK_NEON_COLORS[trk - 1];
      ctx.shadowBlur = 6;
      ctx.textAlign = 'center';
      ctx.fillText(text, x, 25);
      ctx.shadowBlur = 0;
    }

    ctx.font = '500 10px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    for (let time = Math.floor(visibleTop / timeStep) * timeStep; time <= visibleBottom; time += timeStep) {
      const y = HEADER_HEIGHT + time * TIME_UNIT_HEIGHT * zoomLevel - viewport.top;
      if (y < HEADER_HEIGHT || y > h) continue;
      if (time % 5 === 0) {
        ctx.fillStyle = rgbaPurple(0.7);
        ctx.shadowColor = rgbaPurple(0.4);
        ctx.shadowBlur = 3;
      } else {
        ctx.fillStyle = TEXT_MUTED + '66';
        ctx.shadowBlur = 0;
      }
      ctx.fillText(`${time.toFixed(1)}s`, 6, y - 4);
      ctx.shadowBlur = 0;
    }

    const visibleNotes = queryVisibleNotes(spatialIndex, visibleTop, visibleBottom, visibleLeft, visibleRight);

    const draggedNoteId = dragging?.noteId ?? null;

    for (const note of visibleNotes) {
      if (!isNoteVisible(Number(note.time), note.track, visibleTop, visibleBottom, visibleLeft, visibleRight)) continue;

      const cx = LABEL_WIDTH + (note.track - 0.5) * trackWidth - viewport.left;
      const cy = HEADER_HEIGHT + Number(note.time) * TIME_UNIT_HEIGHT * zoomLevel - viewport.top;
      const r = NOTE_RADIUS;
      const isSelected = note.noteId === selectedNoteId;
      const isHovered = note.noteId === hoveredNote;
      const isBeingDragged = note.noteId === draggedNoteId;
      const trackColor = TRACK_NEON_COLORS[note.track - 1] ?? TRACK_NEON_COLORS[0];
      const noteColor = note.color || trackColor;

      if (isBeingDragged) ctx.globalAlpha = 0.35;

      const glowR = r + 8 + Math.sin(t * 3 + Number(note.time)) * 2;
      const glowGrad = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, glowR);
      glowGrad.addColorStop(0, noteColor + '44');
      glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();

      const bodyGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
      bodyGrad.addColorStop(0, WHITE);
      bodyGrad.addColorStop(0.35, noteColor);
      bodyGrad.addColorStop(1, noteColor + '88');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (isSelected) {
        ctx.strokeStyle = WHITE;
        ctx.lineWidth = 3;
        ctx.shadowColor = WHITE;
        ctx.shadowBlur = 14;
      } else if (isHovered) {
        ctx.strokeStyle = noteColor;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = noteColor;
        ctx.shadowBlur = 10;
      } else {
        ctx.strokeStyle = noteColor + '99';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = noteColor;
        ctx.shadowBlur = 4;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (isSelected) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
        ctx.strokeStyle = WHITE;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = t * 40;
        ctx.shadowColor = WHITE;
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;
      }

      ctx.fillStyle = WHITE;
      ctx.font = '600 10px Quicksand, Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 3;
      ctx.fillText(note.title.slice(0, 10), cx, cy + 3.5);
      ctx.shadowBlur = 0;

      if (isBeingDragged) ctx.globalAlpha = 1;
    }

    // Ghost preview while dragging
    const dragTarget = dragTargetRef.current;
    if (dragging && dragTarget) {
      const gx = LABEL_WIDTH + (dragTarget.track - 0.5) * trackWidth - viewport.left;
      const gy = HEADER_HEIGHT + dragTarget.time * TIME_UNIT_HEIGHT * zoomLevel - viewport.top;
      const gtColor = TRACK_NEON_COLORS[dragTarget.track - 1] ?? TRACK_NEON_COLORS[0];
      const gr = NOTE_RADIUS;

      ctx.globalAlpha = 0.5;

      const glowR2 = gr + 8;
      const glowGrad2 = ctx.createRadialGradient(gx, gy, gr * 0.6, gx, gy, glowR2);
      glowGrad2.addColorStop(0, gtColor + '44');
      glowGrad2.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad2;
      ctx.beginPath();
      ctx.arc(gx, gy, glowR2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = gtColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.globalAlpha = 1;
    }

    // Other people's cursors
    for (const cursor of cursorsRef.current) {
      const cx = LABEL_WIDTH + (cursor.track - 0.5) * trackWidth - viewport.left;
      const cy = HEADER_HEIGHT + cursor.time * TIME_UNIT_HEIGHT * zoomLevel - viewport.top;
      if (cx < 0 || cx > w || cy < HEADER_HEIGHT || cy > h) continue;
      ctx.beginPath();
      ctx.arc(cx, cy, NOTE_RADIUS + 4, 0, Math.PI * 2);
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const playheadY = HEADER_HEIGHT + playheadRef.current * TIME_UNIT_HEIGHT * zoomLevel - viewport.top;
    if (playheadY >= HEADER_HEIGHT && playheadY <= h) {
      ctx.fillStyle = GREEN;
      ctx.shadowColor = GREEN;
      ctx.shadowBlur = 10;
      ctx.fillRect(0, playheadY - PLAYHEAD_HEIGHT / 2, w, PLAYHEAD_HEIGHT);
      ctx.shadowBlur = 0;
    }

    for (const s of sparklesRef.current) {
      if (s.x < 0 || s.x > w || s.y < 0 || s.y > h) continue;
      const alpha = s.opacity * (0.5 + 0.5 * Math.sin(t * s.speed * 5 + s.phase));
      ctx.fillStyle = rgbaWhite(alpha);
      ctx.shadowColor = rgbaPurple(alpha);
      ctx.shadowBlur = 4;
      ctx.beginPath();
      const cx2 = s.x;
      const cy2 = s.y;
      const rr = s.r;
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + t * 0.5;
        const ix = cx2 + Math.cos(angle) * rr;
        const iy = cy2 + Math.sin(angle) * rr;
        if (i === 0) ctx.moveTo(ix, iy);
        else ctx.lineTo(ix, iy);
        const sx = cx2 + Math.cos(angle + Math.PI / 4) * rr * 2.5;
        const sy = cy2 + Math.sin(angle + Math.PI / 4) * rr * 2.5;
        ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    timeRef.current = t + 0.016;
    animFrameRef.current = requestAnimationFrame(render);
  }, [spatialIndex, viewport, selectedNoteId, hoveredNote, zoomLevel, gridSize, dragging]);

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(render);
    const onResize = () => {
      sparklesRef.current = [];
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [render]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setViewport({ top: e.currentTarget.scrollTop, left: e.currentTarget.scrollLeft });
  }, []);

  const timeToleranceSeconds = useMemo(() => (NOTE_RADIUS + 6) / (TIME_UNIT_HEIGHT * zoomLevel), [zoomLevel]);

  const getNoteAtScreenPoint = useCallback(
    (mx: number, my: number) => {
      const wx = mx + viewport.left;
      const wy = my + viewport.top;
      const track = clampTrack((wx - LABEL_WIDTH) / trackWidth + 1);
      const time = (wy - HEADER_HEIGHT) / (TIME_UNIT_HEIGHT * zoomLevel);
      const candidate = findNearestNote(spatialIndex, track, time, timeToleranceSeconds);
      if (!candidate) return undefined;
      const cx = LABEL_WIDTH + (candidate.track - 0.5) * trackWidth - viewport.left;
      const cy = HEADER_HEIGHT + Number(candidate.time) * TIME_UNIT_HEIGHT * zoomLevel - viewport.top;
      if (Math.hypot(mx - cx, my - cy) > NOTE_RADIUS + 6) return undefined;
      return candidate;
    },
    [spatialIndex, viewport, zoomLevel, timeToleranceSeconds],
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      // Not fire a click right after a drag-and-drop
      if (justDroppedRef.current) {
        justDroppedRef.current = false;
        return;
      }
      if (viewMode || dragging) return;
      const rect = canvasRef.current!.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      // Not make a note on top of an existing one
      if (getNoteAtScreenPoint(sx, sy)) return;

      const mx = sx + viewport.left;
      const my = sy + viewport.top;

      // Ignore clicks in the gutter/header area
      if (mx < LABEL_WIDTH || mx >= LABEL_WIDTH + TRACK_COUNT * trackWidth || my < HEADER_HEIGHT) return;

      const track = clampTrack((mx - LABEL_WIDTH) / trackWidth + 1);
      let time = (my - HEADER_HEIGHT) / (TIME_UNIT_HEIGHT * zoomLevel);

      if (time < 0 || time > NOTE_TIME_MAX || track < 1 || track > 8) return;

      time = snapToGridEnabled ? snapToGrid(time, gridSize) : time;
      onAddNoteRequest(track, Math.round(time * 100) / 100);
    },
    [viewport, snapToGridEnabled, gridSize, zoomLevel, dragging, viewMode, onAddNoteRequest, getNoteAtScreenPoint],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const note = getNoteAtScreenPoint(mx, my);
      if (note) {
        dispatch(selectNote(note.noteId));
        if (!viewMode) {
          setDragging({ noteId: note.noteId });
          dragOriginRef.current = { track: note.track, time: Number(note.time) };
          dragTargetRef.current = { track: note.track, time: Number(note.time) };
        }
      } else {
        dispatch(selectNote(null));
      }
    },
    [getNoteAtScreenPoint, dispatch, viewMode],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const note = getNoteAtScreenPoint(mx, my);
      setHoveredNote(note?.noteId ?? null);

      const wx = mx + viewport.left;
      const wy = my + viewport.top;
      const hoverTrack = clampTrack((wx - LABEL_WIDTH) / trackWidth + 1);
      const hoverTime = Math.max(0, Math.min(NOTE_TIME_MAX, (wy - HEADER_HEIGHT) / (TIME_UNIT_HEIGHT * zoomLevel)));
      onCursorMove?.(hoverTrack, Math.round(hoverTime * 100) / 100);

      if (dragging) {
        const track = hoverTrack;
        let time = (wy - HEADER_HEIGHT) / (TIME_UNIT_HEIGHT * zoomLevel);
        time = snapToGridEnabled ? snapToGrid(time, gridSize) : time;
        time = Math.max(0, Math.min(NOTE_TIME_MAX, Math.round(time * 100) / 100));
        dragTargetRef.current = { track, time };
      }
    },
    [dragging, viewport, snapToGridEnabled, gridSize, zoomLevel, onMoveNoteRequest, onCursorMove, getNoteAtScreenPoint],
  );

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (viewMode) return;
      const rect = canvasRef.current!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const note = getNoteAtScreenPoint(mx, my);
      if (note) {
        setInlineEdit({ noteId: note.noteId, title: note.title, x: e.clientX, y: e.clientY });
        setTimeout(() => inlineInputRef.current?.focus(), 0);
      }
    },
    [viewMode, getNoteAtScreenPoint],
  );

  const commitInlineEdit = useCallback(() => {
    if (!inlineEdit || !inlineEdit.title.trim()) {
      setInlineEdit(null);
      return;
    }
    dispatch(updateNoteThunk({ noteId: inlineEdit.noteId, dto: { title: inlineEdit.title.trim() } }));
    setInlineEdit(null);
  }, [inlineEdit, dispatch]);

  const handleMouseUp = useCallback(() => {
    if (dragging && dragTargetRef.current) {
      const origin = dragOriginRef.current;
      const target = dragTargetRef.current;
      if (!origin || origin.track !== target.track || origin.time !== target.time) {
        onMoveNoteRequest(dragging.noteId, target.track, target.time);
      }
      justDroppedRef.current = true;
    }
    setDragging(null);
    dragTargetRef.current = null;
    dragOriginRef.current = null;
  }, [dragging, onMoveNoteRequest]);

  // Grab ctrl+wheel events for zooming
  const zoomRef = useRef(zoomLevel);
  zoomRef.current = zoomLevel;
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      setTrackWidth(Math.min(TRACK_WIDTH, Math.max(MIN_TRACK_WIDTH, (w - LABEL_WIDTH) / TRACK_COUNT)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = -Math.sign(e.deltaY) * 0.25;
        dispatch(setZoomLevel(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoomRef.current + delta))));
      } else {
        const scrollEl = containerRef.current;
        if (scrollEl) {
          e.preventDefault();
          scrollEl.scrollTop += e.deltaY;
          scrollEl.scrollLeft += e.deltaX;
        }
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [dispatch]);

  // Let the parent scroll to a specific note (used for URL-based selection)
  useImperativeHandle(
    ref,
    () => ({
      scrollToNote(noteId: string) {
        const allNotes = notes;
        const note = allNotes.find((n) => n.noteId === noteId);
        if (!note) return;
        const el = containerRef.current;
        if (!el) return;
        const z = zoomLevel;
        const noteY = HEADER_HEIGHT + Number(note.time) * TIME_UNIT_HEIGHT * z;
        const viewH = el.clientHeight;
        el.scrollTo({ top: noteY - viewH * 0.4, behavior: 'smooth' });
      },
    }),
    [notes, zoomLevel],
  );

  return (
    <div ref={wrapperRef} className="flex-1 relative" style={{ background: GRADIENT_CANVAS_BG }}>
      {/* Scroll layer - only the spacer, canvas never moves */}
      <div ref={containerRef} className="absolute inset-0 overflow-auto" onScroll={handleScroll}>
        <div style={{ width: canvasWidth, height: canvasHeight, flexShrink: 0 }} />
      </div>

      {/* Canvas overlay - stays fixed within the wrapper */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        style={{ cursor: dragging ? 'grabbing' : hoveredNote ? 'pointer' : viewMode ? 'default' : 'crosshair' }}
        onClick={handleCanvasClick}
        onDoubleClick={handleDoubleClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />

      {/* Collaborator cursor labels */}
      {collaboratorCursors.map((cursor) => {
        const user = onlineUsers[cursor.userId];
        if (!user) return null;
        const cx = LABEL_WIDTH + (cursor.track - 0.5) * trackWidth - viewport.left;
        const cy = HEADER_HEIGHT + cursor.time * TIME_UNIT_HEIGHT * zoomLevel - viewport.top;
        if (cx < 0 || cy < HEADER_HEIGHT) return null;
        return (
          <div
            key={cursor.userId}
            className="absolute pointer-events-none z-10"
            style={{ left: cx, top: cy }}
            title={user.email ? `${user.displayName} (${user.email})` : user.displayName}
          >
            <span
              className="block text-[10px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap backdrop-blur-sm"
              style={{
                background: user.color + '22',
                color: user.color,
                border: `1px solid ${user.color}44`,
              }}
            >
              {user.displayName || user.email}
            </span>
          </div>
        );
      })}

      {/* Inline rename overlay */}
      {inlineEdit && (
        <div className="absolute z-20 animate-slide-up" style={{ left: inlineEdit.x - 80, top: inlineEdit.y - 20 }}>
          <input
            ref={inlineInputRef}
            className="ama-input w-40 text-xs font-semibold text-center"
            value={inlineEdit.title}
            onChange={(e) => setInlineEdit({ ...inlineEdit, title: e.target.value })}
            onBlur={commitInlineEdit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitInlineEdit();
              if (e.key === 'Escape') setInlineEdit(null);
            }}
          />
        </div>
      )}
    </div>
  );
});
