import React, { useState } from 'react';
import { useApp } from '../store';
import { Plus, Edit2, Upload, Film, GripHorizontal, Music, Star } from 'lucide-react';

export const AthleteView: React.FC = () => {
  const { state, actions } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleStartEdit = (id: string, currentName: string) => {
    setEditingId(id);
    setEditName(currentName);
  };

  const handleSaveEdit = (id: string) => {
    if (editName.trim()) {
      actions.updateCategoryName(id, editName);
    }
    setEditingId(null);
  };

  const handleFileUpload = (categoryId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      actions.uploadClip(categoryId, e.target.files[0]);
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== dropIndex) {
      actions.reorderCategories(draggedIndex, dropIndex);
    }
    setDraggedIndex(null);
  };

  return (
    <div className="min-h-screen bg-[#002D62] text-white p-8 flex flex-col">
      <header className="mb-10 flex flex-col items-start flex-shrink-0 border-b border-[#004990] pb-6">
        <div className="flex items-center gap-3 mb-2">
            <div className="flex items-baseline gap-1 select-none pointer-events-none">
                <span className="text-3xl font-black text-white italic tracking-wider">ATHLETES</span>
                <span className="text-3xl font-black text-[#D11241] italic tracking-wider">USA</span>
            </div>
            <Star className="text-[#BFD7EA] w-5 h-5 fill-[#BFD7EA]" />
        </div>
        <p className="text-[#BFD7EA]">Athlete Portal &bull; Media Management</p>
      </header>

      {/* Horizontal scrolling container */}
      <div className="flex-1 overflow-x-auto pb-4">
        <div className="flex gap-6 h-full items-start min-w-max px-2">
          {state.categories.map((category, index) => {
            // Filter out Music and Editor Imports category for Athletes
            if (category.id === 'cat_music' || category.id === 'cat_imports') return null;

            return (
              <div 
                key={category.id} 
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDrop={(e) => handleDrop(e, index)}
                className={`bg-[#004990] rounded-xl border border-[#002D62] shadow-xl overflow-hidden flex flex-col h-[500px] w-[320px] transition-all cursor-default hover:border-[#BFD7EA]/50 ${draggedIndex === index ? 'opacity-50 border-[#BFD7EA] border-dashed' : ''}`}
              >
                <div className="p-4 border-b border-[#002D62] flex justify-between items-center bg-[#003B75] cursor-grab active:cursor-grabbing" title="Drag to reorder">
                  <div className="flex items-center gap-2 overflow-hidden flex-1">
                    <GripHorizontal size={16} className="text-[#BFD7EA]/50 flex-shrink-0" />
                    {editingId === category.id ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onBlur={() => handleSaveEdit(category.id)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(category.id)}
                        autoFocus
                        className="bg-[#002D62] border border-[#BFD7EA] rounded px-2 py-1 text-sm w-full outline-none text-white"
                      />
                    ) : (
                      <h3 className="font-bold text-lg truncate flex items-center gap-2 text-white">
                        {category.name}
                      </h3>
                    )}
                  </div>
                  <button
                    onClick={() => handleStartEdit(category.id, category.name)}
                    className="text-[#BFD7EA] hover:text-white transition-colors ml-2"
                  >
                    <Edit2 size={16} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-[#00234D]">
                  {category.clips.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-[#BFD7EA]/30 space-y-2 opacity-50">
                      <Film size={32} />
                      <span className="text-sm">No clips uploaded</span>
                    </div>
                  ) : (
                    category.clips.map((clipId) => {
                      const clip = state.library[clipId];
                      if (!clip) return null;
                      return (
                        <div key={clipId} className="group relative bg-[#004990] rounded-lg p-2 flex items-center gap-3 border border-[#002D62] hover:border-[#BFD7EA]/50 transition-colors">
                          <div className="w-16 h-10 bg-[#002D62] rounded overflow-hidden flex-shrink-0 relative flex items-center justify-center">
                            {clip.type === 'video' ? (
                              <video src={clip.src} className="w-full h-full object-cover" />
                            ) : clip.type === 'audio' ? (
                              <div className="bg-[#002D62] w-full h-full flex items-center justify-center">
                                  <Music size={20} className="text-[#BFD7EA]" />
                              </div>
                            ) : (
                              <img src={clip.src} className="w-full h-full object-cover" alt="thumbnail" />
                            )}
                            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-all" />
                          </div>
                          <div className="overflow-hidden">
                            <p className="text-sm font-medium truncate text-[#BFD7EA]">{clip.name}</p>
                            <p className="text-xs text-[#BFD7EA]/60">{clip.duration.toFixed(1)}s</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="p-4 border-t border-[#002D62] bg-[#003B75]">
                  <label className="flex items-center justify-center w-full gap-2 cursor-pointer bg-[#D11241] hover:bg-[#b00f37] text-white py-3 px-4 rounded-lg transition-colors font-bold text-sm shadow-md">
                    <Upload size={18} />
                    Upload Media
                    <input
                      type="file"
                      accept="video/*,image/*,audio/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(category.id, e)}
                    />
                  </label>
                </div>
              </div>
            );
          })}

          {/* Spacer to make adding easy visually at the end of the line */}
          <button
             onClick={actions.addCategory}
             className="w-[100px] h-[500px] rounded-xl border-2 border-dashed border-[#004990] flex items-center justify-center text-[#004990] hover:text-[#BFD7EA] hover:border-[#BFD7EA] transition-colors flex-shrink-0 bg-[#00234D]/50"
          >
             <Plus size={32} />
          </button>
        </div>
      </div>
    </div>
  );
};