"use client"

import type React from "react"

import { useRef, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Undo, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface DrawingCanvasProps {
  value: any
  onChange: (value: any) => void
}

function getPoint(e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect()

  // Get the scale factor between canvas resolution and display size
  const scaleX = canvas.width / rect.width
  const scaleY = canvas.height / rect.height

  if ("touches" in e) {
    const touch = e.touches[0] || e.changedTouches[0]
    return {
      x: (touch.clientX - rect.left) * scaleX,
      y: (touch.clientY - rect.top) * scaleY,
    }
  }

  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  }
}

function drawSmoothLine(ctx: CanvasRenderingContext2D, points: { x: number; y: number }[]) {
  if (points.length < 2) return

  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)

  if (points.length === 2) {
    ctx.lineTo(points[1].x, points[1].y)
  } else {
    for (let i = 0; i < points.length - 1; i++) {
      const xc = (points[i].x + points[i + 1].x) / 2
      const yc = (points[i].y + points[i + 1].y) / 2
      ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc)
    }
    const lastPoint = points[points.length - 1]
    ctx.lineTo(lastPoint.x, lastPoint.y)
  }

  ctx.stroke()
}

export function DrawingCanvas({ value, onChange }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [color, setColor] = useState("#000000")
  const [brushSize, setBrushSize] = useState(5)
  const [strokes, setStrokes] = useState<any[]>(value?.strokes || [])

  useEffect(() => {
    const updateCanvasSize = () => {
      if (canvasRef.current && containerRef.current) {
        const container = containerRef.current
        const rect = container.getBoundingClientRect()

        // Set canvas internal resolution to match display size
        canvasRef.current.width = rect.width
        canvasRef.current.height = rect.height

        // Redraw existing strokes at new size
        if (strokes.length > 0) {
          redrawCanvas(strokes)
        }
      }
    }

    updateCanvasSize()
    window.addEventListener("resize", updateCanvasSize)

    return () => window.removeEventListener("resize", updateCanvasSize)
  }, [])

  useEffect(() => {
    if (canvasRef.current && value?.strokes) {
      redrawCanvas(value.strokes)
    }
  }, [])

  useEffect(() => {
    if (strokes.length > 0) {
      const canvas = canvasRef.current
      if (canvas) {
        const dataUrl = canvas.toDataURL("image/png")
        onChange({ strokes, dataUrl })
      }
    } else {
      onChange(null)
    }
  }, [strokes])

  function redrawCanvas(strokesData: any[]) {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d", { willReadFrequently: false })
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    strokesData.forEach((stroke) => {
      ctx.strokeStyle = stroke.color
      ctx.lineWidth = stroke.size
      ctx.lineCap = "round"
      ctx.lineJoin = "round"

      drawSmoothLine(ctx, stroke.points)
    })
  }

  function startDrawing(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    e.preventDefault()
    setIsDrawing(true)

    if (!canvasRef.current) return
    const point = getPoint(e as any, canvasRef.current)

    const newStroke = {
      color,
      size: brushSize,
      points: [point],
    }

    setStrokes([...strokes, newStroke])
  }

  function draw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    e.preventDefault()
    if (!isDrawing || !canvasRef.current) return

    const point = getPoint(e as any, canvasRef.current)

    const updatedStrokes = [...strokes]
    const currentStroke = updatedStrokes[updatedStrokes.length - 1]

    // Only add point if it's far enough from the last point for smoother lines
    const lastPoint = currentStroke.points[currentStroke.points.length - 1]
    const distance = Math.sqrt(Math.pow(point.x - lastPoint.x, 2) + Math.pow(point.y - lastPoint.y, 2))

    if (distance > 1) {
      currentStroke.points.push(point)
      setStrokes(updatedStrokes)

      // Draw only the new segment for better performance
      const ctx = canvasRef.current.getContext("2d")
      if (ctx) {
        ctx.strokeStyle = color
        ctx.lineWidth = brushSize
        ctx.lineCap = "round"
        ctx.lineJoin = "round"

        const points = currentStroke.points
        const len = points.length
        if (len >= 2) {
          const recentPoints = points.slice(Math.max(0, len - 3))
          drawSmoothLine(ctx, recentPoints)
        }
      }
    }
  }

  function stopDrawing() {
    setIsDrawing(false)
  }

  function undo() {
    const newStrokes = strokes.slice(0, -1)
    setStrokes(newStrokes)
    redrawCanvas(newStrokes)
  }

  function clear() {
    setStrokes([])
    const ctx = canvasRef.current?.getContext("2d")
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    }
    onChange(null)
  }

  const colors = ["#000000", "#EF4444", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#92400E"]
  const sizes = [3, 8, 15, 20]

  return (
    <div className="flex flex-col gap-4 h-full p-4">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex gap-2">
          {colors.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={cn(
                "w-8 h-8 rounded-full border-2 transition-all duration-200",
                color === c ? "border-foreground scale-110" : "border-muted hover:scale-105",
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <div className="flex gap-2 items-center">
          {sizes.map((size) => (
            <button
              key={size}
              onClick={() => setBrushSize(size)}
              className={cn(
                "w-10 h-10 rounded-full border-2 transition-all duration-200 flex items-center justify-center bg-background",
                brushSize === size ? "border-foreground scale-110" : "border-muted hover:scale-105",
              )}
            >
              <div className="rounded-full bg-foreground" style={{ width: size, height: size }} />
            </button>
          ))}
        </div>

        <div className="flex gap-2 ml-auto">
          <Button variant="outline" size="icon" onClick={undo} disabled={strokes.length === 0}>
            <Undo className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={clear} disabled={strokes.length === 0}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div ref={containerRef} className="flex-1 min-h-[400px] border-2 rounded-lg overflow-hidden bg-white">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="w-full h-full touch-none cursor-cell"
          style={{ touchAction: "none", display: "block" }}
        />
      </div>
    </div>
  )
}
