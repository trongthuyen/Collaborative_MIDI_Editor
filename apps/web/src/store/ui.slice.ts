import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface UiState {
  darkMode: boolean;
  sidebarOpen: boolean;
  snapToGrid: boolean;
  gridSize: number;
  zoomLevel: number;
  viewMode: boolean;
}

const initialState: UiState = {
  darkMode: true,
  sidebarOpen: true,
  snapToGrid: true,
  gridSize: 1.0,
  zoomLevel: 1.0,
  viewMode: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    toggleSnapToGrid(state) {
      state.snapToGrid = !state.snapToGrid;
    },
    setGridSize(state, action: PayloadAction<number>) {
      state.gridSize = action.payload;
    },
    setZoomLevel(state, action: PayloadAction<number>) {
      state.zoomLevel = action.payload;
    },
    toggleViewMode(state) {
      state.viewMode = !state.viewMode;
    },
  },
});

export const { toggleSidebar, toggleSnapToGrid, setGridSize, setZoomLevel, toggleViewMode } = uiSlice.actions;
export const uiReducer = uiSlice.reducer;
