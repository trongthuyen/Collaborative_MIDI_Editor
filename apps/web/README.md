# web

The frontend - React app with a canvas-based piano roll and neon vibes.

## Run it

```bash
cp .env-sample .env
yarn dev        # starts on :5173
```

## Stack

- **React 18** + TypeScript
- **Redux Toolkit** - state management
- **HTML5 Canvas** - piano roll rendering (handles 10k+ notes fine)
- **Tailwind CSS** - custom dark theme
- **Socket.IO client** - real-time collab

## Folder layout

```
src/
├── main.tsx             # entry
├── App.tsx              # root layout
├── components/
│   ├── PianoRoll/       # the canvas grid
│   ├── NoteEditor/      # side panel for editing a note
│   ├── Playback/        # play/pause transport
│   ├── TopBar/          # song picker + user info
│   ├── BottomBar/       # undo/redo, snap, zoom
│   ├── Auth/            # login / register form
│   ├── SongPanel/       # song info side panel
│   ├── Presence/        # collaborator avatars
│   └── common/          # shared UI bits
├── store/               # Redux slices
├── hooks/               # websocket, playback, undo-redo
├── services/            # API client + websocket
├── constants/           # colors, piano roll dimensions
├── helpers/             # grid math, audio, formatting
└── utils/               # tiny helpers
```
