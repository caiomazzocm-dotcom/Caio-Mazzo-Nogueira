import React, { createContext, useContext, useReducer, useCallback, useEffect } from 'react';
import { ProjectState, TimelineClip, LibraryClip, Category, INITIAL_CATEGORIES, PlayerProfile, Keyframe } from './types';
import { v4 as uuidv4 } from 'uuid'; 

const generateId = () => Math.random().toString(36).substring(2, 9);

interface AppContextType {
  state: ProjectState;
  dispatch: React.Dispatch<Action>;
  actions: {
    addCategory: () => void;
    updateCategoryName: (id: string, name: string) => void;
    reorderCategories: (fromIndex: number, toIndex: number) => void;
    uploadClip: (categoryId: string, file: File) => void;
    addToTimeline: (clipId: string, startTime: number, trackIndex: number) => void;
    updateTimelineClip: (id: string, updates: Partial<TimelineClip>, skipHistory?: boolean) => void;
    deleteTimelineClip: (id: string) => void;
    splitClip: () => void;
    setPlayhead: (time: number) => void;
    togglePlayback: () => void;
    setZoom: (zoom: number) => void;
    updatePlayerProfile: (profile: Partial<PlayerProfile>) => void;
    addMarker: () => void;
    undo: () => void;
    redo: () => void;
  };
}

type Action =
  | { type: 'ADD_CATEGORY' }
  | { type: 'UPDATE_CATEGORY_NAME'; payload: { id: string; name: string } }
  | { type: 'REORDER_CATEGORIES'; payload: { fromIndex: number; toIndex: number } }
  | { type: 'ADD_LIBRARY_CLIP'; payload: { categoryId: string; clip: LibraryClip } }
  | { type: 'ADD_TIMELINE_CLIP'; payload: TimelineClip }
  | { type: 'UPDATE_TIMELINE_CLIP'; payload: { id: string; updates: Partial<TimelineClip>; skipHistory?: boolean } }
  | { type: 'DELETE_TIMELINE_CLIP'; payload: { id: string } }
  | { type: 'SPLIT_CLIP' }
  | { type: 'SET_PLAYHEAD'; payload: number }
  | { type: 'TOGGLE_PLAYBACK' }
  | { type: 'SET_ZOOM'; payload: number }
  | { type: 'UPDATE_PLAYER_PROFILE'; payload: Partial<PlayerProfile> }
  | { type: 'UNDO' }
  | { type: 'REDO' };

const INITIAL_STATE: ProjectState = {
  categories: INITIAL_CATEGORIES,
  library: {
    'lib_marker': {
      id: 'lib_marker',
      categoryId: 'system',
      name: 'Player Spotlight',
      src: '',
      type: 'marker',
      duration: 2,
    }
  },
  timelineClips: [],
  currentTime: 0,
  zoomLevel: 20, 
  isPlaying: false,
  playerProfile: { name: 'Player Name', number: '00' },
  history: { past: [], future: [] },
};

const MAX_HISTORY = 20;

const saveHistory = (state: ProjectState): ProjectState => {
  const { history, isPlaying, currentTime, ...rest } = state;
  const newPast = [...history.past, rest].slice(-MAX_HISTORY);
  return {
    ...state,
    history: {
      past: newPast,
      future: [],
    },
  };
};

// Helper to interpolate keyframes at a specific time
const getInterpolatedPosition = (keyframes: Keyframe[], time: number) => {
    if (keyframes.length === 0) return { x: 50, y: 50 };
    
    // Sort just in case
    const sorted = [...keyframes].sort((a, b) => a.time - b.time);
    
    if (time <= sorted[0].time) return { x: sorted[0].x, y: sorted[0].y };
    if (time >= sorted[sorted.length - 1].time) return { x: sorted[sorted.length - 1].x, y: sorted[sorted.length - 1].y };

    // Find surrounding keyframes
    for (let i = 0; i < sorted.length - 1; i++) {
        if (time >= sorted[i].time && time < sorted[i+1].time) {
            const start = sorted[i];
            const end = sorted[i+1];
            const progress = (time - start.time) / (end.time - start.time);
            return {
                x: start.x + (end.x - start.x) * progress,
                y: start.y + (end.y - start.y) * progress
            };
        }
    }
    return { x: 50, y: 50 };
};

const reducer = (state: ProjectState, action: Action): ProjectState => {
  switch (action.type) {
    case 'ADD_CATEGORY':
      return {
        ...saveHistory(state),
        categories: [...state.categories, { id: generateId(), name: 'New Category', clips: [] }],
      };

    case 'UPDATE_CATEGORY_NAME':
      return {
        ...saveHistory(state),
        categories: state.categories.map((c) =>
          c.id === action.payload.id ? { ...c, name: action.payload.name } : c
        ),
      };

    case 'REORDER_CATEGORIES': {
      const newCategories = [...state.categories];
      const [moved] = newCategories.splice(action.payload.fromIndex, 1);
      newCategories.splice(action.payload.toIndex, 0, moved);
      return {
        ...saveHistory(state),
        categories: newCategories,
      };
    }

    case 'ADD_LIBRARY_CLIP':
      return {
        ...saveHistory(state),
        library: { ...state.library, [action.payload.clip.id]: action.payload.clip },
        categories: state.categories.map((c) =>
          c.id === action.payload.categoryId
            ? { ...c, clips: [...c.clips, action.payload.clip.id] }
            : c
        ),
      };

    case 'ADD_TIMELINE_CLIP':
      return {
        ...saveHistory(state),
        // Deselect all existing clips, then add the new selected one
        timelineClips: [
            ...state.timelineClips.map(c => ({ ...c, selected: false })), 
            action.payload
        ],
      };

    case 'UPDATE_TIMELINE_CLIP': {
      const baseState = action.payload.skipHistory ? state : saveHistory(state);
      return {
        ...baseState,
        timelineClips: state.timelineClips.map((tc) =>
          tc.id === action.payload.id ? { ...tc, ...action.payload.updates } : tc
        ),
      };
    }

    case 'DELETE_TIMELINE_CLIP': {
        const clipToDelete = state.timelineClips.find(c => c.id === action.payload.id);
        const filteredClips = state.timelineClips.filter((tc) => tc.id !== action.payload.id);
        
        // Magnetic Timeline Logic for Track 0 (Video)
        // If a clip is removed from Track 0, we rebuild the track from left to right to remove gaps.
        if (clipToDelete && clipToDelete.trackIndex === 0) {
            const track0Clips = filteredClips
                .filter(c => c.trackIndex === 0)
                .sort((a, b) => a.startTime - b.startTime);
            
            const otherClips = filteredClips.filter(c => c.trackIndex !== 0);
            
            // Re-stack clips starting from 0 to ensure no gaps ("Magnetic" close)
            let cursorTime = 0;
            
            const newTrack0Clips = track0Clips.map((clip) => {
                const newStartTime = cursorTime;
                cursorTime += clip.duration;
                return { ...clip, startTime: newStartTime };
            });

            return {
                ...saveHistory(state),
                timelineClips: [...otherClips, ...newTrack0Clips]
            };
        }

        return {
            ...saveHistory(state),
            timelineClips: filteredClips,
        };
    }

    case 'SPLIT_CLIP': {
      const clipUnderPlayhead = state.timelineClips
        .filter(tc => 
          tc.selected &&
          state.currentTime >= tc.startTime &&
          state.currentTime < tc.startTime + tc.duration
        )
        // CHANGE: Sort Ascending (a - b) to prioritize Track 0 (Video) over Track 3 (Audio)
        .sort((a, b) => a.trackIndex - b.trackIndex)[0];

      if (!clipUnderPlayhead) return state;

      const splitPoint = state.currentTime - clipUnderPlayhead.startTime; // This is the duration of first half
      const splitTimeInSource = clipUnderPlayhead.offset + splitPoint; // This is absolute time in source media/marker timeline
      const originalDuration = clipUnderPlayhead.duration;
      
      let firstHalfKeyframes = clipUnderPlayhead.keyframes;
      let secondHalfKeyframes = clipUnderPlayhead.keyframes;

      // Handle Keyframe splitting for markers
      if (clipUnderPlayhead.keyframes) {
          // If no keyframes exist, keep both halves empty
          if (clipUnderPlayhead.keyframes.length === 0) {
             firstHalfKeyframes = [];
             secondHalfKeyframes = [];
          } else {
             const midpoint = getInterpolatedPosition(clipUnderPlayhead.keyframes, splitTimeInSource);
             
             // First Half: Keep keyframes before split, add split point as end
             firstHalfKeyframes = [
                 ...clipUnderPlayhead.keyframes.filter(k => k.time < splitTimeInSource),
                 { time: splitTimeInSource, ...midpoint }
             ].sort((a, b) => a.time - b.time);

             // Second Half: Keep keyframes after split (adjust time), add split point as start (at time 0)
             secondHalfKeyframes = [
                 { time: 0, ...midpoint },
                 ...clipUnderPlayhead.keyframes
                     .filter(k => k.time > splitTimeInSource)
                     .map(k => ({ ...k, time: k.time - splitPoint })) // Adjust time relative to new start
             ].sort((a, b) => a.time - b.time);
          }
      }
      
      const updatedFirstHalf: TimelineClip = {
        ...clipUnderPlayhead,
        duration: splitPoint,
        selected: false,
        keyframes: firstHalfKeyframes
      };

      const secondHalf: TimelineClip = {
        ...clipUnderPlayhead,
        id: generateId(),
        startTime: state.currentTime,
        offset: clipUnderPlayhead.offset + splitPoint,
        duration: originalDuration - splitPoint,
        selected: true,
        keyframes: secondHalfKeyframes
      };

      return {
        ...saveHistory(state),
        timelineClips: state.timelineClips
          .map((tc) => (tc.id === clipUnderPlayhead.id ? updatedFirstHalf : tc))
          .concat(secondHalf),
      };
    }

    case 'SET_PLAYHEAD':
      return { ...state, currentTime: Math.max(0, action.payload) };

    case 'TOGGLE_PLAYBACK':
      return { ...state, isPlaying: !state.isPlaying };

    case 'SET_ZOOM':
      return { ...state, zoomLevel: Math.max(5, Math.min(200, action.payload)) };

    case 'UPDATE_PLAYER_PROFILE':
      return {
        ...saveHistory(state),
        playerProfile: { ...state.playerProfile, ...action.payload },
      };

    case 'UNDO': {
      if (state.history.past.length === 0) return state;
      const previous = state.history.past[state.history.past.length - 1];
      const newPast = state.history.past.slice(0, -1);
      const currentSnapshot = {
        categories: state.categories,
        library: state.library,
        timelineClips: state.timelineClips,
        zoomLevel: state.zoomLevel,
        playerProfile: state.playerProfile,
      };
      return {
        ...state,
        ...previous,
        history: {
          past: newPast,
          future: [currentSnapshot, ...state.history.future],
        },
      };
    }

    case 'REDO': {
      if (state.history.future.length === 0) return state;
      const next = state.history.future[0];
      const newFuture = state.history.future.slice(1);
      const currentSnapshot = {
        categories: state.categories,
        library: state.library,
        timelineClips: state.timelineClips,
        zoomLevel: state.zoomLevel,
        playerProfile: state.playerProfile,
      };
      return {
        ...state,
        ...next,
        history: {
          past: [...state.history.past, currentSnapshot],
          future: newFuture,
        },
      };
    }

    default:
      return state;
  }
};

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);

  useEffect(() => {
    let interval: number;
    if (state.isPlaying) {
      const startTime = Date.now();
      const startHead = state.currentTime;
      interval = window.setInterval(() => {
        const delta = (Date.now() - startTime) / 1000;
        dispatch({ type: 'SET_PLAYHEAD', payload: startHead + delta });
      }, 16);
    }
    return () => clearInterval(interval);
  }, [state.isPlaying]);

  const actions = {
    addCategory: () => dispatch({ type: 'ADD_CATEGORY' }),
    updateCategoryName: (id: string, name: string) =>
      dispatch({ type: 'UPDATE_CATEGORY_NAME', payload: { id, name } }),
    reorderCategories: (fromIndex: number, toIndex: number) => 
      dispatch({ type: 'REORDER_CATEGORIES', payload: { fromIndex, toIndex } }),
    
    uploadClip: async (categoryId: string, file: File) => {
      const url = URL.createObjectURL(file);
      let type: 'video' | 'audio' | 'image' = 'image';
      if (file.type.startsWith('video')) type = 'video';
      else if (file.type.startsWith('audio')) type = 'audio';

      const createClip = (duration: number) => ({
        id: generateId(),
        categoryId,
        name: file.name,
        src: url,
        type,
        duration,
      });

      if (type === 'image') {
        dispatch({ type: 'ADD_LIBRARY_CLIP', payload: { categoryId, clip: createClip(5) } });
        return;
      }

      const getDuration = (mediaType: 'video' | 'audio', mediaUrl: string): Promise<number> => {
        return new Promise((resolve) => {
          const element = document.createElement(mediaType);
          element.preload = 'metadata';
          
          element.onloadedmetadata = () => {
            if (element.duration === Infinity) {
              // Force duration calculation for some browsers/formats (mp3)
              element.currentTime = 1e101;
              element.ontimeupdate = () => {
                element.ontimeupdate = null;
                element.currentTime = 0;
                resolve(Number.isFinite(element.duration) && element.duration > 0 ? element.duration : 10);
              };
            } else {
              resolve(Number.isFinite(element.duration) && element.duration > 0 ? element.duration : 10);
            }
          };
          
          element.onerror = () => resolve(10);
          element.src = mediaUrl;
        });
      };
      
      const duration = await getDuration(type, url);
      dispatch({ type: 'ADD_LIBRARY_CLIP', payload: { categoryId, clip: createClip(duration) } });
    },

    addToTimeline: (clipId: string, startTime: number, trackIndex: number) => {
      const clip = state.library[clipId];
      if (!clip) return;
      
      const isMarker = clip.type === 'marker';
      
      const newTimelineClip: TimelineClip = {
        id: generateId(),
        libraryClipId: clipId,
        trackIndex,
        startTime,
        duration: clip.duration,
        offset: 0,
        scale: 1,
        position: { x: 0, y: 0 },
        rotation: 0,
        opacity: 1,
        volume: 1,
        selected: true, // Auto-select new items
        ...(isMarker ? {
            keyframes: [] // Initialize with no keyframes so it doesn't default to center
        } : {})
      };
      dispatch({ type: 'ADD_TIMELINE_CLIP', payload: newTimelineClip });
    },
    updateTimelineClip: (id: string, updates: Partial<TimelineClip>, skipHistory?: boolean) =>
      dispatch({ type: 'UPDATE_TIMELINE_CLIP', payload: { id, updates, skipHistory } }),
    deleteTimelineClip: (id: string) => dispatch({ type: 'DELETE_TIMELINE_CLIP', payload: { id } }),
    splitClip: () => dispatch({ type: 'SPLIT_CLIP' }),
    setPlayhead: (time: number) => dispatch({ type: 'SET_PLAYHEAD', payload: time }),
    togglePlayback: () => dispatch({ type: 'TOGGLE_PLAYBACK' }),
    setZoom: (zoom: number) => dispatch({ type: 'SET_ZOOM', payload: zoom }),
    updatePlayerProfile: (profile: Partial<PlayerProfile>) => dispatch({ type: 'UPDATE_PLAYER_PROFILE', payload: profile }),
    addMarker: () => {
        // Find a spot on the overlay track (index 1) at current time
        const duration = 2.0; // Freeze for 2 seconds
        dispatch({ type: 'ADD_TIMELINE_CLIP', payload: {
            id: generateId(),
            libraryClipId: 'lib_marker',
            trackIndex: 1, // Overlay Track 1
            startTime: state.currentTime,
            duration: duration,
            offset: 0,
            scale: 1,
            position: { x: 0, y: 0 },
            rotation: 0,
            opacity: 1,
            volume: 0,
            selected: true,
            keyframes: [] // Initialize with no keyframes. User must click to track.
        }});
    },
    undo: () => dispatch({ type: 'UNDO' }),
    redo: () => dispatch({ type: 'REDO' }),
  };

  return <AppContext.Provider value={{ state, dispatch, actions }}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};