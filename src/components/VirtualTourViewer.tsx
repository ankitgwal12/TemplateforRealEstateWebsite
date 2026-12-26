import React, { useRef, useState } from 'react';
import { Maximize2, Minimize2, ZoomIn, ZoomOut, Compass, RotateCcw } from 'lucide-react';
import { LUXURY_IMAGES } from '../assets/luxuryImages';

interface RoomScene {
  id: string;
  label: string;
  subtitle: string;
  image: string;
  initialPan: number;
}

interface VirtualTourViewerProps {
  title: string;
  rooms?: RoomScene[];
}

const DEFAULT_ROOMS: RoomScene[] = [
  {
    id: 'great-room',
    label: 'Great Room & Horizon',
    subtitle: 'Double-aspect living & skyline lounge (sample panorama)',
    image: LUXURY_IMAGES.penthousePanorama,
    initialPan: 50,
  },
  {
    id: 'courtyard',
    label: 'Dusk Courtyard',
    subtitle: 'Reflecting pool & bronze pavilion facade (sample panorama)',
    image: LUXURY_IMAGES.contactDusk,
    initialPan: 50,
  },
  {
    id: 'residence',
    label: 'Poolside Pavilion',
    subtitle: 'Architectural twilight exterior view (sample panorama)',
    image: LUXURY_IMAGES.heroMansion,
    initialPan: 55,
  },
];

export const VirtualTourViewer: React.FC<VirtualTourViewerProps> = ({
  title,
  rooms = DEFAULT_ROOMS,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [panX, setPanX] = useState(rooms[0]?.initialPan ?? 50);
  const [panY, setPanY] = useState(50);
  const [zoom, setZoom] = useState(1.25);
  const [dragging, setDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  const activeRoom = rooms[activeIdx] || rooms[0];

  const handlePointerDown = (e: React.PointerEvent) => {
    setDragging(true);
    lastPos.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !lastPos.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    setPanX((prev) => Math.max(0, Math.min(100, prev - dx * 0.14)));
    setPanY((prev) => Math.max(20, Math.min(80, prev - dy * 0.1)));
  };

  const handlePointerUp = () => {
    setDragging(false);
    lastPos.current = null;
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      void document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const selectRoom = (idx: number) => {
    setActiveIdx(idx);
    setPanX(rooms[idx]?.initialPan ?? 50);
    setPanY(50);
    setZoom(1.25);
  };

  return (
    <div
      ref={containerRef}
      className="bg-[#171717] text-white border border-[#2A2825] overflow-hidden flex flex-col"
    >
      {/* Top Viewer Toolbar */}
      <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Compass className="w-4 h-4 text-[#B99A68] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-white truncate">
              Interactive 360° Virtual Walkthrough · {title}
            </p>
            <p className="text-[11px] text-white/60 truncate">{activeRoom.subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1.0, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="w-8 h-8 rounded-[4px] border border-white/15 hover:border-[#B99A68] flex items-center justify-center"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.1, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="w-8 h-8 rounded-[4px] border border-white/15 hover:border-[#B99A68] flex items-center justify-center"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPanX(50);
              setPanY(50);
              setZoom(1.25);
            }}
            aria-label="Reset camera view"
            className="w-8 h-8 rounded-[4px] border border-white/15 hover:border-[#B99A68] flex items-center justify-center"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            className="w-8 h-8 rounded-[4px] border border-white/15 hover:border-[#B99A68] flex items-center justify-center"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Draggable Panoramic Viewport */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={(e) => {
          e.preventDefault();
          setZoom((z) => Math.max(1, Math.min(2.1, Number((z - e.deltaY * 0.001).toFixed(2)))));
        }}
        className={`relative w-full h-[360px] sm:h-[440px] overflow-hidden select-none touch-none ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className="absolute inset-0 bg-no-repeat transition-[background-size] duration-150"
          style={{
            backgroundImage: `url(${activeRoom.image})`,
            backgroundPosition: `${panX}% ${panY}%`,
            backgroundSize: `${Math.round(zoom * 145)}% auto`,
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />

        {/* Room Navigation Hotspot Indicator */}
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-white/80 font-console-mono bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-[4px]">
            Drag to rotate · Heading {Math.round(panX * 3.6)}° · {Math.round(zoom * 100)}%
          </span>
          <div className="flex flex-wrap gap-2">
            {rooms.map((room, idx) => (
              <button
                key={room.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectRoom(idx);
                }}
                className={`px-3 py-1.5 text-[11px] font-medium rounded-[4px] border transition-colors ${
                  idx === activeIdx
                    ? 'bg-[#B99A68] text-[#171717] border-[#B99A68]'
                    : 'bg-black/55 text-white border-white/20 hover:border-[#B99A68]'
                }`}
              >
                {room.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
