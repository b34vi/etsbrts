import React, { useRef } from 'react';
import { PlacedItem } from '../utils/layout';

interface MiniMapProps {
  placedItems: PlacedItem[];
  panX: number;
  panY: number;
  canvasWidth: number;
  canvasHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  hoveredId: string | null;
  selectedId: string | null;
  onJumpTo: (nextPanX: number, nextPanY: number) => void;
  onEaseTo: (nextPanX: number, nextPanY: number) => void;
  onDragStateChange: (isDragging: boolean, releaseMouseX?: number, releaseMouseY?: number) => void;
}

const DESKTOP_MAP_WIDTH = 120;
const DESKTOP_MAP_HEIGHT = 80;
const MOBILE_MAP_WIDTH = 90;
const MOBILE_MAP_HEIGHT = 60;
const DRAG_THRESHOLD_PX = 3;

export function MiniMap({
  placedItems,
  panX,
  panY,
  canvasWidth,
  canvasHeight,
  viewportWidth,
  viewportHeight,
  hoveredId,
  selectedId,
  onJumpTo,
  onEaseTo,
  onDragStateChange,
}: MiniMapProps) {
  const isMobile = viewportWidth < 768;
  const mapWidth = isMobile ? MOBILE_MAP_WIDTH : DESKTOP_MAP_WIDTH;
  const mapHeight = isMobile ? MOBILE_MAP_HEIGHT : DESKTOP_MAP_HEIGHT;

  const mapRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<{
    pointerId: number;
    downClientX: number;
    downClientY: number;
    grabOffsetX: number;
    grabOffsetY: number;
    didDrag: boolean;
  } | null>(null);

  const safeCanvasW = Math.max(1, canvasWidth);
  const safeCanvasH = Math.max(1, canvasHeight);
  const maxPanX = Math.max(0, safeCanvasW - viewportWidth);
  const maxPanY = Math.max(0, safeCanvasH - viewportHeight);

  const rectW = Math.max(4, Math.min(mapWidth, (viewportWidth / safeCanvasW) * mapWidth));
  const rectH = Math.max(4, Math.min(mapHeight, (viewportHeight / safeCanvasH) * mapHeight));
  const maxRectX = Math.max(0, mapWidth - rectW);
  const maxRectY = Math.max(0, mapHeight - rectH);

  const rectX = maxPanX > 0 ? Math.max(0, Math.min(maxRectX, (panX / maxPanX) * maxRectX)) : 0;
  const rectY = maxPanY > 0 ? Math.max(0, Math.min(maxRectY, (panY / maxPanY) * maxRectY)) : 0;

  const clientToMapCoords = (clientX: number, clientY: number) => {
    const el = mapRef.current;
    if (!el) return { mapX: 0, mapY: 0 };
    const bounds = el.getBoundingClientRect();
    const relX = bounds.width > 0 ? (clientX - bounds.left) / bounds.width : 0;
    const relY = bounds.height > 0 ? (clientY - bounds.top) / bounds.height : 0;
    return {
      mapX: Math.max(0, Math.min(mapWidth, relX * mapWidth)),
      mapY: Math.max(0, Math.min(mapHeight, relY * mapHeight)),
    };
  };

  const panFromRectTopLeft = (targetRectX: number, targetRectY: number) => {
    const clampedRectX = Math.max(0, Math.min(maxRectX, targetRectX));
    const clampedRectY = Math.max(0, Math.min(maxRectY, targetRectY));
    return {
      panX: maxRectX > 0 ? (clampedRectX / maxRectX) * maxPanX : 0,
      panY: maxRectY > 0 ? (clampedRectY / maxRectY) * maxPanY : 0,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    const { mapX, mapY } = clientToMapCoords(e.clientX, e.clientY);
    const isInsideRect =
      mapX >= rectX &&
      mapX <= rectX + rectW &&
      mapY >= rectY &&
      mapY <= rectY + rectH;

    gestureRef.current = {
      pointerId: e.pointerId,
      downClientX: e.clientX,
      downClientY: e.clientY,
      grabOffsetX: isInsideRect ? mapX - rectX : rectW / 2,
      grabOffsetY: isInsideRect ? mapY - rectY : rectH / 2,
      didDrag: false,
    };

    onDragStateChange(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== e.pointerId) return;
    e.stopPropagation();

    const movedDist = Math.hypot(
      e.clientX - gesture.downClientX,
      e.clientY - gesture.downClientY
    );
    if (!gesture.didDrag && movedDist >= DRAG_THRESHOLD_PX) {
      gesture.didDrag = true;
    }

    if (gesture.didDrag) {
      const { mapX, mapY } = clientToMapCoords(e.clientX, e.clientY);
      const next = panFromRectTopLeft(
        mapX - gesture.grabOffsetX,
        mapY - gesture.grabOffsetY
      );
      onJumpTo(next.panX, next.panY);
    }
  };

  const finishGesture = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== e.pointerId) return;
    e.stopPropagation();

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasClick = !cancelled && !gesture.didDrag;
    gestureRef.current = null;
    if (e.pointerType === 'mouse') {
      onDragStateChange(false, e.clientX, e.clientY);
    } else {
      onDragStateChange(false);
    }

    if (wasClick) {
      const { mapX, mapY } = clientToMapCoords(e.clientX, e.clientY);
      const next = panFromRectTopLeft(mapX - rectW / 2, mapY - rectH / 2);
      onEaseTo(next.panX, next.panY);
    }
  };

  return (
    <div
      ref={mapRef}
      role="region"
      aria-label="Exhibition canvas mini-map"
      data-fixed-ui="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishGesture(e, false)}
      onPointerCancel={(e) => finishGesture(e, true)}
      style={{
        width: `${mapWidth}px`,
        height: `${mapHeight}px`,
      }}
      className="fixed bottom-[calc(12px+env(safe-area-inset-bottom))] right-[calc(12px+env(safe-area-inset-right))] z-40 border border-[#111111] bg-[#FFE14D] overflow-hidden select-none touch-none cursor-crosshair"
    >
      {/* Item dots */}
      {placedItems.map(({ item, centerX, centerY }) => {
        const isHighlighted = item.id === hoveredId || item.id === selectedId;
        const leftPx = Math.max(1, Math.min(mapWidth - 4, Math.round(centerX * mapWidth) - 1));
        const topPx = Math.max(1, Math.min(mapHeight - 4, Math.round(centerY * mapHeight) - 1));

        return (
          <span
            key={item.id}
            aria-hidden="true"
            style={{ left: `${leftPx}px`, top: `${topPx}px` }}
            className={`pointer-events-none absolute w-[3px] h-[3px] ${
              isHighlighted ? 'bg-[#E8432E]' : 'bg-[#111111]'
            }`}
          />
        );
      })}

      {/* Viewport indicator rectangle */}
      <div
        aria-hidden="true"
        style={{
          width: `${rectW}px`,
          height: `${rectH}px`,
          transform: `translate3d(${rectX}px, ${rectY}px, 0)`,
        }}
        className="pointer-events-none absolute top-0 left-0 border border-[#2F6BFF]"
      />
    </div>
  );
}
