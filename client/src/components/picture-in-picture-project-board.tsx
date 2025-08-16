import { useState, useEffect } from "react";
import { ProjectBoard } from "./project-board";
import { Button } from "@/components/ui/button";
import { X, Maximize2, Minimize2 } from "lucide-react";

interface PictureInPictureProjectBoardProps {
  onClose: () => void;
}

export function PictureInPictureProjectBoard({ onClose }: PictureInPictureProjectBoardProps) {
  const [position, setPosition] = useState({ x: 100, y: 100 });
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [isDragging, setIsDragging] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  return (
    <div
      className="fixed z-50 bg-background border border-border rounded-lg shadow-2xl resize overflow-hidden"
      style={{
        left: position.x,
        top: position.y,
        width: isMinimized ? 300 : size.width,
        height: isMinimized ? 60 : size.height,
        minWidth: 300,
        minHeight: 200,
        maxWidth: '90vw',
        maxHeight: '90vh'
      }}
    >
      {/* Header Bar */}
      <div
        className="flex items-center justify-between p-3 bg-muted cursor-move border-b border-border"
        onMouseDown={handleMouseDown}
      >
        <h3 className="font-semibold text-sm">Project Board</h3>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsMinimized(!isMinimized)}
            className="h-6 w-6 p-0"
          >
            {isMinimized ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-6 w-6 p-0"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <div className="p-4 h-full overflow-auto">
          <ProjectBoard />
        </div>
      )}

      {/* Resize Handle */}
      {!isMinimized && (
        <div
          className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize bg-muted"
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startY = e.clientY;
            const startWidth = size.width;
            const startHeight = size.height;

            const handleResize = (e: MouseEvent) => {
              setSize({
                width: Math.max(300, startWidth + (e.clientX - startX)),
                height: Math.max(200, startHeight + (e.clientY - startY))
              });
            };

            const handleResizeEnd = () => {
              document.removeEventListener('mousemove', handleResize);
              document.removeEventListener('mouseup', handleResizeEnd);
            };

            document.addEventListener('mousemove', handleResize);
            document.addEventListener('mouseup', handleResizeEnd);
          }}
        />
      )}
    </div>
  );
}