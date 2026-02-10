import React, { useRef, useState, useEffect } from 'react';
import { useApp } from '../store';
import { 
  Play, Pause, SkipBack, SkipForward, Scissors, 
  Trash2, Undo, Redo, ZoomIn, ZoomOut, Volume2, 
  ChevronRight, ChevronDown, Video, Music,
  Upload, Monitor, Target, User,
  MousePointer2, LogOut, RotateCw, Move, Layers, Grid, GripVertical
} from 'lucide-react';
import { TimelineClip } from '../types';

// --- Sidebar Component ---
const Sidebar = () => {
  const { state, actions } = useApp();
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>(
    state.categories.reduce((acc, cat) => ({ ...acc, [cat.id]: true }), {})
  );

  const toggleCat = (id: string) => {
    setExpandedCats(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDragStart = (e: React.DragEvent, clipId: string) => {
    e.dataTransfer.setData('clipId', clipId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleEditorUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      // Default to the first category (Editor Imports)
      const targetCatId = state.categories[0].id;
      actions.uploadClip(targetCatId, e.target.files[0]);
    }
  };

  const handleDoubleClick = (clipId: string) => {
      const clip = state.library[clipId];
      if (!clip) return;

      // Determine track based on type
      let trackIndex = 0;
      if (clip.type === 'audio') trackIndex = 3; // Audio 1
      else if (clip.type === 'video' || clip.type === 'image') trackIndex = 0; // Main Track
      else return; 

      // Find insertion point (end of last clip on this track)
      const trackClips = state.timelineClips.filter(c => c.trackIndex === trackIndex);
      const startTime = trackClips.length > 0 
          ? Math.max(...trackClips.map(c => c.startTime + c.duration)) 
          : 0;

      actions.addToTimeline(clipId, startTime, trackIndex);
  };

  return (
    <div className="w-72 bg-gray-900 border-r border-gray-800 flex flex-col h-full flex-shrink-0 z-20">
      <div className="p-4 border-b border-gray-800 flex justify-between items-center">
        <h2 className="text-gray-400 text-xs font-bold uppercase tracking-wider">Media Browser</h2>
        <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white p-1.5 rounded-md transition-colors" title="Import Media">
           <Upload size={14} />
           <input type="file" className="hidden" accept="video/*,audio/*,image/*" onChange={handleEditorUpload} />
        </label>
      </div>
      <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
        {state.categories.map(cat => (
          <div key={cat.id} className="mb-2">
            <button 
              onClick={() => toggleCat(cat.id)}
              className="flex items-center gap-2 w-full text-left p-2 hover:bg-gray-800 rounded text-gray-300 font-medium text-sm transition-colors"
            >
              {expandedCats[cat.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              {cat.name}
              <span className="ml-auto text-xs text-gray-600">{cat.clips.length}</span>
            </button>
            
            {expandedCats[cat.id] && (
              <div className="ml-2 pl-2 border-l border-gray-800 mt-1 space-y-1">
                {cat.clips.map(clipId => {
                  const clip = state.library[clipId];
                  if(!clip) return null;
                  return (
                    <div 
                      key={clipId}
                      draggable
                      onDragStart={(e) => handleDragStart(e, clipId)}
                      onDoubleClick={() => handleDoubleClick(clipId)}
                      title="Drag to timeline or Double-click to append"
                      className="group flex items-center gap-3 p-2 rounded cursor-grab active:cursor-grabbing hover:bg-gray-800 transition-colors border border-transparent hover:border-gray-700 select-none"
                    >
                      <div className="w-10 h-10 bg-black rounded overflow-hidden flex-shrink-0 relative border border-gray-700 flex items-center justify-center pointer-events-none">
                         {clip.type === 'video' ? (
                            <>
                                <video src={clip.src} className="w-full h-full object-cover opacity-60" />
                                <Video size={16} className="absolute text-gray-200 shadow-sm"/> 
                            </>
                         ) : clip.type === 'audio' ? (
                             <Music size={16} className="text-purple-400"/>
                         ) : (
                             <img src={clip.src} className="w-full h-full object-cover" />
                         )}
                      </div>
                      <div className="min-w-0 pointer-events-none">
                        <p className="text-xs text-gray-300 truncate font-medium">{clip.name}</p>
                        <p className="text-[10px] text-gray-500">{clip.duration.toFixed(1)}s</p>
                      </div>
                    </div>
                  );
                })}
                {cat.clips.length === 0 && <div className="text-xs text-gray-600 p-2 italic">No footage</div>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// --- Inspector Component ---
const Inspector = () => {
  const { state, actions } = useApp();
  const selectedClip = state.timelineClips.find(c => c.selected);
  const [activeTab, setActiveTab] = useState<'video' | 'audio'>('video');

  const libraryClip = selectedClip ? state.library[selectedClip.libraryClipId] : null;
  const isAudio = libraryClip?.type === 'audio';

  // Fix: Only reset active tab when the SELECTED CLIP changes.
  // This allows manual switching between Video/Audio tabs for video clips.
  useEffect(() => {
    if (!selectedClip || !libraryClip) return;
    
    if (libraryClip.type === 'audio') {
        setActiveTab('audio');
    } else {
        // Default to video for new selections, but don't force it if user is manually switching
        setActiveTab('video');
    }
  }, [selectedClip?.id]); 

  if (!selectedClip || !libraryClip) {
    return (
      <div className="w-80 bg-gray-900 border-l border-gray-800 flex flex-col items-center justify-center text-gray-500 gap-2 p-8 text-center flex-shrink-0 z-20">
        <Monitor size={32} strokeWidth={1.5} />
        <p className="text-sm">Select a clip to edit properties</p>
      </div>
    );
  }

  return (
    <div className="w-80 bg-gray-900 border-l border-gray-800 flex flex-col flex-shrink-0 z-20 h-full overflow-y-auto custom-scrollbar">
       {/* Tabs */}
       <div className="flex items-center border-b border-gray-800">
          {!isAudio && (
             <button 
               onClick={() => setActiveTab('video')}
               className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${activeTab === 'video' ? 'text-blue-400 border-blue-500' : 'text-gray-500 border-transparent hover:text-gray-300'}`}
             >
               Video
             </button>
          )}
          <button 
            onClick={() => setActiveTab('audio')}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${activeTab === 'audio' ? 'text-green-400 border-green-500' : 'text-gray-500 border-transparent hover:text-gray-300'}`}
          >
            Audio
          </button>
       </div>

       <div className="p-4 space-y-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-200 truncate pr-2">{libraryClip.name}</h3>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700 uppercase">{libraryClip.type}</span>
          </div>

          {activeTab === 'video' && (
            <>
              {/* Transform Section */}
              <div className="space-y-4">
                 <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
                    <Move size={12} /> Transform
                 </div>
                 
                 {/* Scale */}
                 <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs text-gray-400">
                       <label>Scale</label>
                       <span className="font-mono text-blue-400">{Math.round((selectedClip.scale || 1) * 100)}%</span>
                    </div>
                    <input 
                       type="range" 
                       min="0.1" 
                       max="3.0" 
                       step="0.05"
                       value={selectedClip.scale || 1} 
                       onChange={(e) => actions.updateTimelineClip(selectedClip.id, { scale: parseFloat(e.target.value) })}
                       className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                 </div>

                 {/* Position */}
                 <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs text-gray-400">
                       <label>Position (X, Y)</label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                       <div className="flex items-center bg-gray-800 rounded px-2 py-1 border border-gray-700 focus-within:border-blue-500">
                          <span className="text-xs text-gray-500 mr-2">X</span>
                          <input 
                             type="number"
                             value={Math.round(selectedClip.position?.x || 0)}
                             onChange={(e) => actions.updateTimelineClip(selectedClip.id, { position: { ...selectedClip.position, x: Number(e.target.value) } })}
                             className="bg-transparent w-full text-xs text-white outline-none font-mono"
                          />
                       </div>
                       <div className="flex items-center bg-gray-800 rounded px-2 py-1 border border-gray-700 focus-within:border-blue-500">
                          <span className="text-xs text-gray-500 mr-2">Y</span>
                          <input 
                             type="number"
                             value={Math.round(selectedClip.position?.y || 0)}
                             onChange={(e) => actions.updateTimelineClip(selectedClip.id, { position: { ...selectedClip.position, y: Number(e.target.value) } })}
                             className="bg-transparent w-full text-xs text-white outline-none font-mono"
                          />
                       </div>
                    </div>
                 </div>

                 {/* Rotation */}
                 <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs text-gray-400">
                       <label>Rotate</label>
                       <span className="font-mono text-gray-300">{selectedClip.rotation || 0}°</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <RotateCw size={14} className="text-gray-500" />
                       <input 
                          type="range" 
                          min="-180" 
                          max="180" 
                          step="1"
                          value={selectedClip.rotation || 0} 
                          onChange={(e) => actions.updateTimelineClip(selectedClip.id, { rotation: parseInt(e.target.value) })}
                          className="flex-1 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-gray-400"
                       />
                    </div>
                 </div>
              </div>

              <hr className="border-gray-800" />

              {/* Opacity Section */}
               <div className="space-y-4">
                 <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
                    <Layers size={12} /> Blend
                 </div>
                 <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs text-gray-400">
                       <label>Opacity</label>
                       <span className="font-mono text-blue-400">{Math.round((selectedClip.opacity ?? 1) * 100)}%</span>
                    </div>
                    <input 
                       type="range" 
                       min="0" 
                       max="1" 
                       step="0.01"
                       value={selectedClip.opacity ?? 1} 
                       onChange={(e) => actions.updateTimelineClip(selectedClip.id, { opacity: parseFloat(e.target.value) })}
                       className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                 </div>
               </div>
            </>
          )}

          {activeTab === 'audio' && (
             <div className="space-y-4">
                 <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
                    <Volume2 size={12} /> Audio Config
                 </div>
                 
                 <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs text-gray-400">
                       <label>Volume</label>
                       <span className="font-mono text-green-400">{Math.round((selectedClip.volume ?? 1) * 100)}%</span>
                    </div>
                    <input 
                       type="range" 
                       min="0" 
                       max="1.5" 
                       step="0.05"
                       value={selectedClip.volume ?? 1} 
                       onChange={(e) => actions.updateTimelineClip(selectedClip.id, { volume: parseFloat(e.target.value) })}
                       className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-green-500"
                    />
                 </div>
             </div>
          )}
       </div>
    </div>
  );
};

// Helper component to manage independent media elements
const MediaController: React.FC<{
  clip: TimelineClip;
  src: string;
  globalTime: number;
  isPlaying: boolean;
  type: 'video' | 'audio' | 'image' | 'marker';
}> = ({ clip, src, globalTime, isPlaying, type }) => {
  const ref = useRef<HTMLVideoElement | HTMLAudioElement>(null);
  
  useEffect(() => {
    if(!ref.current || type === 'image' || type === 'marker') return;
    
    const media = ref.current;
    const seekTime = (globalTime - clip.startTime) + clip.offset;
    
    // Sync check - improved threshold
    if (Math.abs(media.currentTime - seekTime) > 0.1) {
      media.currentTime = seekTime;
    }
    
    media.volume = clip.volume;

    if (isPlaying) {
      const playPromise = media.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    } else {
      media.pause();
    }
  }, [globalTime, isPlaying, clip, type]);

  if (type === 'image' || type === 'marker') return null;
  const Tag = type === 'video' ? 'video' : 'audio';
  
  // Render hidden media elements to produce sound
  return <Tag ref={ref as any} src={src} className="hidden" />;
};


// --- Player Component ---
const Player = () => {
  const { state, actions } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const [showGrid, setShowGrid] = useState(false); // Toggle for grid
  const dragStartRef = useRef<{ 
      startX: number; 
      startY: number; 
      initialPosX: number; 
      initialPosY: number;
      clipId: string; 
  } | null>(null);
  
  // Active clips for Audio Engine
  const activeClips = state.timelineClips.filter(c => 
    state.currentTime >= c.startTime && state.currentTime < c.startTime + c.duration
  );

  // Visuals: Only show the top-most VIDEO clip (we need to account for frozen time now)
  // We need to find if we are inside a marker, and if so, what underlying video *would* be playing
  // But also, we need to allow the video clip to persist if we are effectively paused inside it.

  // 1. Calculate Adjustment for Freeze Frames
  let freezeAdjustment = 0;
  let isFrozen = false;
  let freezeTime = 0;
  let activeMarkerClip: TimelineClip | undefined;

  // Sort markers by time
  const markers = state.timelineClips
     .filter(c => state.library[c.libraryClipId]?.type === 'marker')
     .sort((a,b) => a.startTime - b.startTime);

  for (const marker of markers) {
      if (state.currentTime >= marker.startTime + marker.duration) {
          // We have passed this marker. The video should be "delayed" by the marker duration
          freezeAdjustment += marker.duration;
      } else if (state.currentTime >= marker.startTime) {
          // We are INSIDE this marker.
          isFrozen = true;
          freezeTime = marker.startTime - freezeAdjustment; // Lock video to the start of the marker (adjusted)
          activeMarkerClip = marker;
          // We don't add full duration yet, we are frozen.
          break; // Only one freeze at a time
      }
  }

  // Effective time for the video track is current global time minus the duration of all COMPLETED freeze frames
  const effectiveVideoTime = isFrozen ? freezeTime : (state.currentTime - freezeAdjustment);

  // Find the video clip that exists at the EFFECTIVE time
  const topVideoClip = state.timelineClips
    .filter(c => {
       const type = state.library[c.libraryClipId]?.type;
       // Check if clip covers the effective time
       const start = c.startTime;
       const end = c.startTime + c.duration;
       return (type === 'video' || type === 'image') && effectiveVideoTime >= start && effectiveVideoTime < end;
    })
    .sort((a, b) => a.trackIndex - b.trackIndex)
    .pop();

  const sourceClip = topVideoClip ? state.library[topVideoClip.libraryClipId] : null;
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && topVideoClip) {
      const seekTime = (effectiveVideoTime - topVideoClip.startTime) + topVideoClip.offset;
      
      // Update video time
      if (Math.abs(videoRef.current.currentTime - seekTime) > 0.1 || isFrozen) {
          videoRef.current.currentTime = seekTime;
      }

      // Playback Logic
      if (state.isPlaying && !isFrozen) {
          videoRef.current.play().catch(() => {});
      } else {
          // Pause if global is paused OR if we are frozen
          videoRef.current.pause();
      }
    }
  }, [state.currentTime, state.isPlaying, topVideoClip, effectiveVideoTime, isFrozen]);

  const handlePreviewClick = (e: React.MouseEvent) => {
    if (!activeMarkerClip || !activeMarkerClip.selected) return;
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    // KEYFRAME LOGIC
    // 1. Calculate current time in the clip's local timeline
    // Note: When clicking inside a freeze frame, the clipTime is relative to the marker start
    const clipTime = (state.currentTime - activeMarkerClip.startTime) + activeMarkerClip.offset;
    
    // 2. Get existing keyframes or init
    const keyframes = activeMarkerClip.keyframes ? [...activeMarkerClip.keyframes] : [];
    
    // 3. Check if there is a keyframe close to this time (within 0.1s) to update, otherwise add new
    const existingIndex = keyframes.findIndex(k => Math.abs(k.time - clipTime) < 0.1);
    
    if (existingIndex >= 0) {
        keyframes[existingIndex] = { time: clipTime, x, y };
    } else {
        keyframes.push({ time: clipTime, x, y });
    }
    
    // 4. Sort
    keyframes.sort((a, b) => a.time - b.time);

    actions.updateTimelineClip(activeMarkerClip.id, { keyframes });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    // If a marker is selected, we prioritize marker clicking logic (handled in click, but we avoid drag)
    if (activeMarkerClip?.selected) return;

    if (topVideoClip?.selected && !isFrozen) {
        e.preventDefault();
        setIsDraggingVideo(true);
        dragStartRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            initialPosX: topVideoClip.position?.x || 0,
            initialPosY: topVideoClip.position?.y || 0,
            clipId: topVideoClip.id
        };
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
        if (!isDraggingVideo || !dragStartRef.current) return;
        
        const { startX, startY, initialPosX, initialPosY, clipId } = dragStartRef.current;
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;
        
        actions.updateTimelineClip(clipId, { 
            position: { x: initialPosX + deltaX, y: initialPosY + deltaY } 
        });
    };

    const handleMouseUp = () => {
        if (isDraggingVideo) {
            setIsDraggingVideo(false);
            dragStartRef.current = null;
        }
    };

    if (isDraggingVideo) {
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }
    
    return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingVideo, actions]);

  // Render Marker with Interpolation
  const renderMarker = () => {
    if (!activeMarkerClip || !activeMarkerClip.keyframes || activeMarkerClip.keyframes.length === 0) return null;
    
    // We are inside the marker, so state.currentTime is valid for keyframe interpolation logic
    // relative to the marker's own timeline
    const clipTime = (state.currentTime - activeMarkerClip.startTime) + activeMarkerClip.offset;
    const keyframes = activeMarkerClip.keyframes;

    let currentX = 50;
    let currentY = 50;

    // Interpolation Logic
    if (clipTime <= keyframes[0].time) {
        currentX = keyframes[0].x;
        currentY = keyframes[0].y;
    } else if (clipTime >= keyframes[keyframes.length - 1].time) {
        currentX = keyframes[keyframes.length - 1].x;
        currentY = keyframes[keyframes.length - 1].y;
    } else {
        // Find surrounding
        for (let i = 0; i < keyframes.length - 1; i++) {
            if (clipTime >= keyframes[i].time && clipTime < keyframes[i+1].time) {
                const start = keyframes[i];
                const end = keyframes[i+1];
                const progress = (clipTime - start.time) / (end.time - start.time);
                currentX = start.x + (end.x - start.x) * progress;
                currentY = start.y + (end.y - start.y) * progress;
                break;
            }
        }
    }

    return (
        <div 
          className="absolute inset-0 pointer-events-none overflow-hidden"
        >
             {/* Spotlight Effect - Full Screen Overlay with Hole */}
             <div 
                className="absolute w-[200px] h-[200px] rounded-full transition-transform duration-100 ease-linear"
                style={{ 
                    left: `${currentX}%`, 
                    top: `${currentY}%`,
                    transform: `translate(-50%, -50%) scale(${activeMarkerClip.scale || 1})`,
                    // This giant box-shadow creates the dimmed background while leaving the center clear
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.65)' 
                }}
             >
                {/* Glowing Ring */}
                <div className="absolute inset-0 rounded-full border-2 border-white/80 shadow-[0_0_20px_rgba(255,255,255,0.5)] animate-pulse" />
                
                {/* Label */}
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-white text-black text-[10px] font-bold px-2 py-0.5 rounded shadow-lg whitespace-nowrap">
                   PLAYER {state.playerProfile.number}
                </div>
             </div>
        </div>
    );
  };

  return (
    <div className="flex-1 bg-black flex flex-col relative border-b border-gray-800 min-h-0">
      
      {/* Audio Engine: Renders invisible media elements for audio mixing */}
      <div className="hidden">
        {activeClips.map(clip => {
           const libClip = state.library[clip.libraryClipId];
           if (!libClip) return null;
           return (
             <MediaController 
                key={clip.id} 
                clip={clip} 
                globalTime={state.currentTime} 
                isPlaying={state.isPlaying} 
                src={libClip.src}
                type={libClip.type}
             />
           );
        })}
      </div>

      <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-[#0a0a0a] p-8">
        {/* Aspect Ratio Container (16:9 for YouTube) */}
        <div 
            ref={containerRef}
            className={`aspect-video w-full max-h-full bg-black relative shadow-2xl border border-gray-800 overflow-hidden group ${activeMarkerClip?.selected ? 'cursor-crosshair' : (topVideoClip?.selected ? 'cursor-move' : '')}`}
            onClick={handlePreviewClick}
            onMouseDown={handleMouseDown}
        >
            
            {/* Resolution Indicator */}
            <div className="absolute top-2 right-2 z-20 px-2 py-1 bg-black/50 backdrop-blur text-[10px] font-mono text-gray-500 rounded border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
               1920x1080 (16:9)
            </div>

            {sourceClip ? (
              <div 
                className="relative transition-transform duration-75 w-full h-full flex items-center justify-center origin-center"
                style={{ 
                   // Apply transform properties here
                   transform: `
                     translate(${topVideoClip?.position?.x || 0}px, ${topVideoClip?.position?.y || 0}px) 
                     rotate(${topVideoClip?.rotation || 0}deg) 
                     scale(${topVideoClip?.scale || 1})
                   `,
                   opacity: topVideoClip?.opacity ?? 1
                }}
              >
                {/* Visual Only - Muted */}
                {sourceClip.type === 'video' ? (
                    <video
                      ref={videoRef}
                      src={sourceClip.src}
                      className="w-full h-full object-contain"
                      muted={true} 
                    />
                ) : (
                    <img 
                      src={sourceClip.src} 
                      className="w-full h-full object-contain" 
                    />
                )}
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-800 gap-4">
                <Monitor size={64} strokeWidth={1} />
                <span className="text-sm font-mono tracking-widest">NO SIGNAL</span>
              </div>
            )}
            
            {/* GRID OVERLAY (YouTube Safe Zones) */}
            {showGrid && (
                <div className="absolute inset-0 pointer-events-none z-30 opacity-70">
                    {/* Action Safe (90%) */}
                    <div className="absolute inset-[5%] border border-blue-500/40 border-dashed rounded-sm">
                        <span className="absolute top-1 left-1 text-[8px] text-blue-400 font-mono">ACTION SAFE</span>
                    </div>
                    {/* Title Safe (80%) */}
                    <div className="absolute inset-[10%] border border-green-500/40 border-dashed rounded-sm">
                        <span className="absolute top-1 left-1 text-[8px] text-green-400 font-mono">TITLE SAFE</span>
                    </div>
                    {/* Center Crosshair */}
                    <div className="absolute top-1/2 left-0 w-full h-px bg-white/20"></div>
                    <div className="absolute left-1/2 top-0 h-full w-px bg-white/20"></div>
                    
                    {/* YouTube Standard 16:9 Reminder */}
                    <div className="absolute bottom-2 right-2 text-[9px] text-gray-500 font-mono">
                        YouTube 16:9 HD
                    </div>
                </div>
            )}

            {/* OVERLAYS */}
            {renderMarker()}

            {/* Overlay Timecode */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-sm bg-black/70 px-4 py-1.5 rounded-full text-white border border-white/10 backdrop-blur-md z-10 pointer-events-none shadow-lg">
              {new Date(state.currentTime * 1000).toISOString().substr(11, 8)}
            </div>
            
            {activeMarkerClip?.selected && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#a3e635]/90 text-black px-3 py-1 rounded-full text-xs font-bold animate-pulse pointer-events-none shadow-lg">
                    REC: Click to add tracking point
                </div>
            )}
        </div>
      </div>

      {/* Transport Controls */}
      <div className="h-14 bg-gray-900 border-t border-gray-800 flex items-center justify-center gap-6 flex-shrink-0 z-20 shadow-up relative">
         {/* Toggle Grid Button */}
         <button 
            onClick={() => setShowGrid(!showGrid)} 
            className={`absolute left-8 flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-colors ${showGrid ? 'text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}
         >
            <Grid size={14} /> Guides
         </button>

         <button onClick={() => actions.setPlayhead(0)} className="text-gray-400 hover:text-white transition-colors"><SkipBack size={18} /></button>
         <button 
            onClick={actions.togglePlayback} 
            className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
         >
           {state.isPlaying ? <Pause size={20} fill="black" /> : <Play size={20} fill="black" className="ml-0.5"/>}
         </button>
         <button onClick={() => actions.setPlayhead(state.timelineClips.length > 0 ? Math.max(...state.timelineClips.map(c => c.startTime + c.duration)) : 0)} className="text-gray-400 hover:text-white transition-colors"><SkipForward size={18} /></button>
      </div>
    </div>
  );
};

// --- Timeline Component ---
const Timeline = () => {
  const { state, actions } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const [smoothZoom, setSmoothZoom] = useState(state.zoomLevel);
  const [isScrubbing, setIsScrubbing] = useState(false);
  
  // State for drag/resize operations
  const [dragInteraction, setDragInteraction] = useState<{
    type: 'move' | 'resize';
    clipId: string;
    startX: number;
    initialStartTime: number;
    initialDuration: number;
  } | null>(null);

  useEffect(() => {
    let animationFrameId: number;
    const animate = () => {
      setSmoothZoom((prev) => {
        const diff = state.zoomLevel - prev;
        if (Math.abs(diff) < 0.1) return state.zoomLevel;
        return prev + diff * 0.2;
      });
      animationFrameId = requestAnimationFrame(animate);
    };
    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, [state.zoomLevel]);

  // Global mouse handlers for drag/resize
  useEffect(() => {
    if (!dragInteraction) return;

    const handleGlobalMouseMove = (e: MouseEvent) => {
      e.preventDefault();
      const deltaX = e.clientX - dragInteraction.startX;
      const deltaTime = deltaX / smoothZoom;

      if (dragInteraction.type === 'move') {
        const newTime = Math.max(0, dragInteraction.initialStartTime + deltaTime);
        actions.updateTimelineClip(dragInteraction.clipId, { startTime: newTime }, true); // skipHistory: true
      } else if (dragInteraction.type === 'resize') {
        const newDuration = Math.max(0.1, dragInteraction.initialDuration + deltaTime);
        actions.updateTimelineClip(dragInteraction.clipId, { duration: newDuration }, true); // skipHistory: true
      }
    };

    const handleGlobalMouseUp = () => {
      setDragInteraction(null);
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [dragInteraction, smoothZoom, actions]);

  const handleClipMouseDown = (e: React.MouseEvent, clip: TimelineClip) => {
    e.stopPropagation(); // Prevent timeline scrubbing
    e.preventDefault();

    // Select clip if not selected
    if (!clip.selected) {
        actions.updateTimelineClip(clip.id, { selected: true }, false); // Save history on selection change
         state.timelineClips.forEach(c => {
           if (c.id !== clip.id && c.selected) actions.updateTimelineClip(c.id, { selected: false }, true);
        });
    } else {
        // Snapshot current state before dragging starts (empty update triggers history save)
        actions.updateTimelineClip(clip.id, {}, false);
    }

    setDragInteraction({
      type: 'move',
      clipId: clip.id,
      startX: e.clientX,
      initialStartTime: clip.startTime,
      initialDuration: clip.duration
    });
  };

  const handleResizeMouseDown = (e: React.MouseEvent, clip: TimelineClip) => {
    e.stopPropagation();
    e.preventDefault();
    
    // Snapshot current state
    actions.updateTimelineClip(clip.id, {}, false);

    setDragInteraction({
      type: 'resize',
      clipId: clip.id,
      startX: e.clientX,
      initialStartTime: clip.startTime,
      initialDuration: clip.duration
    });
  };
  
  // Group clips by track
  const clipsByTrack: Record<number, TimelineClip[]> = {};
  state.timelineClips.forEach(c => {
    if (!clipsByTrack[c.trackIndex]) clipsByTrack[c.trackIndex] = [];
    clipsByTrack[c.trackIndex].push(c);
  });

  const handleMouseDown = (e: React.MouseEvent) => {
    // Only left click
    if (e.button !== 0) return;
    if (!containerRef.current) return;
    
    // Avoid triggering scrubbing when clicking scrollbars
    const { clientWidth, clientHeight } = containerRef.current;
    const rect = containerRef.current.getBoundingClientRect();
    const isScrollBar = 
        (e.clientX - rect.left >= clientWidth) || 
        (e.clientY - rect.top >= clientHeight);
    
    if (isScrollBar) return;

    setIsScrubbing(true);
    const scrollLeft = containerRef.current.scrollLeft;
    const x = e.clientX - rect.left + scrollLeft;
    actions.setPlayhead(Math.max(0, x / smoothZoom));
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isScrubbing || !containerRef.current) return;
      e.preventDefault();
      
      const rect = containerRef.current.getBoundingClientRect();
      const scrollLeft = containerRef.current.scrollLeft;
      const x = e.clientX - rect.left + scrollLeft;
      actions.setPlayhead(Math.max(0, x / smoothZoom));
    };

    const handleMouseUp = () => {
      if (isScrubbing) {
        setIsScrubbing(false);
      }
    };

    if (isScrubbing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isScrubbing, smoothZoom]);

  // Calculate total duration for width
  const maxTime = state.timelineClips.reduce((acc, clip) => Math.max(acc, clip.startTime + clip.duration), 0);
  const containerWidth = Math.max(window.innerWidth, (maxTime + 5) * smoothZoom);

  return (
    <div className="flex-1 bg-[#111] flex flex-col min-h-0 border-t border-gray-800">
         {/* Timeline Toolbar */}
         <div className="h-10 bg-[#1a1a1a] border-b border-gray-800 flex items-center px-4 gap-4 flex-shrink-0">
             <div className="flex items-center gap-1">
                 <button onClick={actions.splitClip} className="p-1.5 hover:bg-gray-700 rounded text-gray-300" title="Split Clip (S)">
                    <Scissors size={14} />
                 </button>
                 <button onClick={() => {
                     const selected = state.timelineClips.find(c => c.selected);
                     if(selected) actions.deleteTimelineClip(selected.id);
                 }} className="p-1.5 hover:bg-gray-700 rounded text-gray-300" title="Delete">
                    <Trash2 size={14} />
                 </button>
             </div>
             <div className="h-4 w-px bg-gray-700" />
             <div className="flex items-center gap-1">
                 <button onClick={actions.undo} className="p-1.5 hover:bg-gray-700 rounded text-gray-300" title="Undo"><Undo size={14} /></button>
                 <button onClick={actions.redo} className="p-1.5 hover:bg-gray-700 rounded text-gray-300" title="Redo"><Redo size={14} /></button>
             </div>
             <button onClick={actions.addMarker} className="ml-4 flex items-center gap-1 bg-[#a3e635] text-black px-2 py-1 rounded text-xs font-bold hover:bg-[#8ec92d] transition-colors">
                 <Target size={12} /> Add Spotlight
             </button>
             <div className="ml-auto flex items-center gap-2">
                 <ZoomOut size={14} className="text-gray-500" />
                 <input 
                    type="range" min="5" max="200" 
                    value={state.zoomLevel} 
                    onChange={(e) => actions.setZoom(Number(e.target.value))}
                    className="w-24 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-gray-400"
                 />
                 <ZoomIn size={14} className="text-gray-500" />
             </div>
         </div>

         {/* Timeline Scroll Area */}
         <div 
           className="flex-1 overflow-auto relative custom-scrollbar bg-[#0f0f0f]" 
           ref={containerRef} 
           onMouseDown={handleMouseDown}
         >
             <div className="relative h-full" style={{ width: containerWidth }}>
                 
                 {/* Ruler */}
                 <div className="h-6 border-b border-gray-800 bg-[#1a1a1a] sticky top-0 z-20 flex items-end pointer-events-none">
                     {Array.from({ length: Math.ceil((containerWidth / smoothZoom) / 5) }).map((_, i) => (
                         <div key={i} className="absolute bottom-0 border-l border-gray-600 text-[9px] text-gray-500 pl-1 select-none" style={{ left: i * 5 * smoothZoom, height: '40%' }}>
                             {i * 5}s
                         </div>
                     ))}
                 </div>

                 {/* Tracks */}
                 <div className="py-2 space-y-1">
                     {[0, 1, 3].map(trackIndex => (
                         <div key={trackIndex} className="relative h-16 bg-[#161616] border-y border-gray-800/30 group">
                             {/* Track Header (sticky left) */}
                             <div className="sticky left-0 w-20 h-full z-10 bg-gradient-to-r from-[#161616] to-transparent pointer-events-none flex items-center pl-2">
                                 <span className="text-[10px] font-bold text-gray-600 uppercase">
                                     {trackIndex === 0 ? 'Video' : trackIndex === 1 ? 'Overlay' : 'Audio'}
                                 </span>
                             </div>

                             {/* Clips */}
                             {clipsByTrack[trackIndex]?.map(clip => {
                                 const libClip = state.library[clip.libraryClipId];
                                 if (!libClip) return null;
                                 return (
                                     <div
                                         key={clip.id}
                                         onMouseDown={(e) => handleClipMouseDown(e, clip)}
                                         className={`absolute top-2 bottom-2 rounded-md overflow-hidden cursor-grab active:cursor-grabbing border shadow-sm select-none transition-colors ${clip.selected ? 'border-[#D11241] ring-1 ring-[#D11241] z-10' : 'border-gray-700/50 hover:border-gray-500'}`}
                                         style={{
                                             left: clip.startTime * smoothZoom,
                                             width: clip.duration * smoothZoom,
                                             backgroundColor: libClip.type === 'audio' ? '#1f2937' : '#2d3748',
                                         }}
                                     >
                                          {/* Clip content */}
                                          <div className="w-full h-full flex items-center px-2 relative pointer-events-none">
                                              {/* Thumbnails repeating for video */}
                                              {(libClip.type === 'video' || libClip.type === 'image') && (
                                                  <div className="absolute inset-0 flex opacity-20 pointer-events-none">
                                                      {Array.from({ length: Math.ceil((clip.duration * smoothZoom) / 40) }).map((_, i) => (
                                                         <img key={i} src={libClip.src} className="h-full w-[40px] object-cover" />
                                                      ))}
                                                  </div>
                                              )}
                                              {/* Marker strip */}
                                              {libClip.type === 'marker' && (
                                                  <div className="absolute inset-0 bg-[#a3e635]/20 pointer-events-none" />
                                              )}
                                              
                                              <span className="relative z-10 text-[10px] text-white/90 font-medium truncate drop-shadow-md">
                                                  {libClip.name}
                                              </span>
                                          </div>

                                          {/* Resize Handle (Right) */}
                                          {clip.selected && (
                                              <div 
                                                  className="absolute top-0 right-0 bottom-0 w-3 cursor-e-resize z-20 flex items-center justify-center group/handle hover:bg-white/20"
                                                  onMouseDown={(e) => handleResizeMouseDown(e, clip)}
                                              >
                                                  <div className="w-1 h-4 bg-white/50 rounded-full group-hover/handle:bg-white" />
                                              </div>
                                          )}
                                     </div>
                                 );
                             })}
                         </div>
                     ))}
                 </div>

                 {/* Playhead */}
                 <div 
                    className="absolute top-0 bottom-0 w-px bg-[#D11241] z-30 pointer-events-none"
                    style={{ left: state.currentTime * smoothZoom }}
                 >
                     <div className="absolute -top-1 -translate-x-1/2 text-[#D11241]">
                         <Target size={14} fill="currentColor" />
                     </div>
                 </div>
             </div>
         </div>
    </div>
  );
};

export const EditorView: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const { state, actions } = useApp();
  
  // Refs to access latest state/actions inside event listener without re-binding on every frame
  const stateRef = useRef(state);
  const actionsRef = useRef(actions);
  
  useEffect(() => {
      stateRef.current = state;
      actionsRef.current = actions;
  }, [state, actions]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const tagName = activeEl?.tagName.toLowerCase();
      // Avoid triggering shortcuts if user is typing in an input
      if (tagName === 'input' || tagName === 'textarea' || activeEl?.isContentEditable) {
         return;
      }

      const currentActions = actionsRef.current;
      const currentState = stateRef.current;

      // SPACE: Toggle Playback
      if (e.code === 'Space') {
        e.preventDefault();
        currentActions.togglePlayback();
        return;
      }

      // SPLIT: Cmd+B / Ctrl+B
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyB') {
          e.preventDefault();
          currentActions.splitClip();
          return;
      }

      // DELETE: Backspace / Delete
      if (e.code === 'Delete' || e.code === 'Backspace') {
          // Find selected clip from ref state
          const selectedClip = currentState.timelineClips.find(c => c.selected);
          if (selectedClip) {
             e.preventDefault();
             currentActions.deleteTimelineClip(selectedClip.id);
          }
          return;
      }

      // UNDO / REDO (Cmd+Z / Ctrl+Z)
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') {
          e.preventDefault();
          if (e.shiftKey) {
             currentActions.redo();
          } else {
             currentActions.undo();
          }
          return;
      }
      
      // REDO Alternate (Cmd+Y / Ctrl+Y)
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyY') {
          e.preventDefault();
          currentActions.redo();
          return;
      }

      // SEEKING: Arrow Keys
      if (e.code === 'ArrowLeft') {
          e.preventDefault();
          // Shift = 1s jump, Normal = 0.1s nudge
          const amount = e.shiftKey ? 1 : 0.1;
          currentActions.setPlayhead(currentState.currentTime - amount);
          return;
      }
      if (e.code === 'ArrowRight') {
          e.preventDefault();
          const amount = e.shiftKey ? 1 : 0.1;
          currentActions.setPlayhead(currentState.currentTime + amount);
          return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []); // Run once on mount

  return (
    <div className="flex flex-col h-screen w-full bg-black text-white overflow-hidden">
        {/* Header */}
        <header className="h-12 bg-[#0a0a0a] border-b border-gray-800 flex items-center justify-between px-4 flex-shrink-0 z-30">
            <div className="flex items-center gap-2">
                 <span className="text-lg font-black italic tracking-tighter text-white">
                    ATHLETES<span className="text-[#D11241]">USA</span>
                 </span>
                 <span className="text-[10px] bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded border border-gray-700 font-mono">STUDIO</span>
            </div>
            
            <button 
                onClick={onLogout}
                className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-white transition-colors"
            >
                <LogOut size={14} /> EXIT STUDIO
            </button>
        </header>
        
        {/* Main Workspace */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
            <Sidebar />
            
            <div className="flex-1 flex flex-col min-w-0 bg-black">
                <Player />
                <Timeline />
            </div>

            <Inspector />
        </div>
    </div>
  );
};
