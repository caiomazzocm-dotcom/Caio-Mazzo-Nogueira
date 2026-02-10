export interface LibraryClip {
  id: string;
  categoryId: string;
  name: string;
  src: string; // URL to video/image
  type: 'video' | 'image' | 'audio' | 'marker';
  duration: number; // in seconds
  thumbnail?: string;
}

export interface Category {
  id: string;
  name: string;
  clips: string[]; // Array of Clip IDs
}

export interface Keyframe {
  time: number; // Relative to the start of the clip (seconds)
  x: number; // 0-100%
  y: number; // 0-100%
}

export interface TimelineClip {
  id: string;
  libraryClipId: string;
  trackIndex: number; // 0-2 for Video, 3-4 for Audio
  startTime: number; // Where it sits on the timeline (seconds)
  duration: number; // How long the clip plays (seconds)
  offset: number; // Start point within the source media (trimming)
  scale: number; // 1 = 100%
  position: { x: number; y: number }; // Pixels relative to center
  rotation: number; // Degrees
  opacity: number; // 0 to 1
  volume: number; // 0 to 1
  selected?: boolean;
  // Marker specific properties
  keyframes?: Keyframe[]; 
}

export interface PlayerProfile {
  name: string;
  number: string;
}

export interface ProjectState {
  categories: Category[];
  library: Record<string, LibraryClip>;
  timelineClips: TimelineClip[];
  currentTime: number; // Playhead position in seconds
  zoomLevel: number; // Pixels per second
  isPlaying: boolean;
  playerProfile: PlayerProfile;
  history: {
    past: Omit<ProjectState, 'history' | 'isPlaying' | 'currentTime'>[];
    future: Omit<ProjectState, 'history' | 'isPlaying' | 'currentTime'>[];
  };
}

export type ViewMode = 'athlete' | 'editor';

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat_imports', name: 'Editor Imports', clips: [] },
  { id: 'cat_goals', name: 'Goals', clips: [] },
  { id: 'cat_assists', name: 'Assists', clips: [] },
  { id: 'cat_defense', name: 'Defensive Actions', clips: [] },
  { id: 'cat_attack', name: 'Attacking Actions', clips: [] },
  { id: 'cat_music', name: 'Music / Audio', clips: [] },
];