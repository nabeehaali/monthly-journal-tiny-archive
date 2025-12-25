"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Palette } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

interface ThemeCustomizerProps {
  year: number
  month: number
  onThemeChange: (theme: MonthTheme) => void
  currentTheme?: MonthTheme
  accentColor?: string
}

export interface MonthTheme {
  primary: string
  accent: string
  background: string
  pageBackground: string
  patternData?: string // Added pattern data URL
}

const presetThemes = [
  {
    name: "Warm Sunset",
    primary: "#FF6B6B",
    accent: "#FFD93D",
    background: "#FFF5E6",
    pageBackground: "#FFF9F0",
  },
  {
    name: "Ocean Breeze",
    primary: "#4ECDC4",
    accent: "#45B7D1",
    background: "#E8F5F7",
    pageBackground: "#F0F9FB",
  },
  {
    name: "Forest Green",
    primary: "#6BCB77",
    accent: "#4D96A9",
    background: "#F0F8F5",
    pageBackground: "#F5FBF8",
  },
  {
    name: "Lavender Dreams",
    primary: "#B185DB",
    accent: "#E8A0BF",
    background: "#FAF5FF",
    pageBackground: "#FDF9FF",
  },
  {
    name: "Autumn Harvest",
    primary: "#E76F51",
    accent: "#F4A261",
    background: "#FFF8F0",
    pageBackground: "#FFFCF7",
  },
  {
    name: "Midnight Blue",
    primary: "#5B8DEE",
    accent: "#9B59B6",
    background: "#EEF2FF",
    pageBackground: "#F5F7FF",
  },
  {
    name: "Cherry Blossom",
    primary: "#FFB7C5",
    accent: "#FF9EAA",
    background: "#FFF5F7",
    pageBackground: "#FFF9FB",
  },
  {
    name: "Mint Fresh",
    primary: "#98D8C8",
    accent: "#6BCB77",
    background: "#F0FFF4",
    pageBackground: "#F7FFFB",
  },
]

export function ThemeCustomizer({ year, month, onThemeChange, currentTheme, accentColor }: ThemeCustomizerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedTheme, setSelectedTheme] = useState<MonthTheme>(
    currentTheme || {
      primary: "#6366f1",
      accent: "#8b5cf6",
      background: "#f8fafc",
      pageBackground: "#ffffff",
    },
  )

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [patternColor, setPatternColor] = useState("#000000")

  useEffect(() => {
    if (canvasRef.current && selectedTheme.patternData) {
      const canvas = canvasRef.current
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0)
      }
      img.src = selectedTheme.patternData
    }
  }, [isOpen])

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height

    let clientX: number
    let clientY: number

    if ("touches" in e) {
      clientX = e.touches[0].clientX
      clientY = e.touches[0].clientY
    } else {
      clientX = e.clientX
      clientY = e.clientY
    }

    const x = (clientX - rect.left) * scaleX
    const y = (clientY - rect.top) * scaleY

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    setIsDrawing(true)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return

    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height

    let clientX: number
    let clientY: number

    if ("touches" in e) {
      e.preventDefault()
      clientX = e.touches[0].clientX
      clientY = e.touches[0].clientY
    } else {
      clientX = e.clientX
      clientY = e.clientY
    }

    const x = (clientX - rect.left) * scaleX
    const y = (clientY - rect.top) * scaleY

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.lineTo(x, y)
    ctx.strokeStyle = patternColor
    ctx.lineWidth = 3
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.stroke()
  }

  const stopDrawing = () => {
    setIsDrawing(false)
  }

  const clearPattern = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  const handlePresetSelect = (preset: (typeof presetThemes)[0]) => {
    const theme = {
      primary: preset.primary,
      accent: preset.accent,
      background: preset.background,
      pageBackground: preset.pageBackground,
      patternData: selectedTheme.patternData, // Keep existing pattern
    }
    setSelectedTheme(theme)
  }

  const handleSave = () => {
    const canvas = canvasRef.current
    let patternData = selectedTheme.patternData

    if (canvas) {
      patternData = canvas.toDataURL()
    }

    onThemeChange({ ...selectedTheme, patternData })
    setIsOpen(false)
  }

  const handleReset = () => {
    setSelectedTheme({
      primary: "#6366f1",
      accent: "#8b5cf6",
      background: "#f8fafc",
      pageBackground: "#ffffff",
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 transition-all bg-transparent"
          onMouseEnter={(e) => {
            if (accentColor) {
              e.currentTarget.style.backgroundColor = accentColor
              e.currentTarget.style.borderColor = accentColor
              e.currentTarget.style.color = "#ffffff"
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = ""
            e.currentTarget.style.borderColor = ""
            e.currentTarget.style.color = ""
          }}
        >
          <Palette className="h-4 w-4" />
          Customize Theme
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-black">Customize Month Theme</DialogTitle>
          <DialogDescription className="text-black/70">Choose a color theme for this month's journal</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <Label className="text-base font-semibold mb-3 block text-black">Preset Themes</Label>
            <div className="grid grid-cols-2 gap-3">
              {presetThemes.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => handlePresetSelect(preset)}
                  className="flex items-center gap-3 p-3 rounded-lg border-2 hover:border-primary/50 transition-all hover:scale-105 active:scale-95"
                  style={{
                    borderColor: selectedTheme.primary === preset.primary ? preset.primary : "hsl(var(--border))",
                    backgroundColor: preset.pageBackground,
                  }}
                >
                  <div className="flex gap-1">
                    <div
                      className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: preset.primary }}
                    />
                    <div
                      className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: preset.accent }}
                    />
                  </div>
                  <span className="text-sm font-medium text-black">{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t pt-6">
            <Label className="text-base font-semibold mb-3 block text-black">Custom Colors</Label>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/20">
                <input
                  id="pageBackground"
                  type="color"
                  value={selectedTheme.pageBackground}
                  onChange={(e) => setSelectedTheme({ ...selectedTheme, pageBackground: e.target.value })}
                  className="w-12 h-12 rounded-full border-none p-0 cursor-pointer shadow-sm hover:scale-110 transition-transform flex-shrink-0"
                  style={{ backgroundColor: selectedTheme.pageBackground }}
                />
                <div className="flex-1 min-w-0">
                  <Label htmlFor="pageBackground" className="text-xs font-medium mb-1 block text-black">
                    Website Background
                  </Label>
                  <input
                    type="text"
                    value={selectedTheme.pageBackground}
                    onChange={(e) => setSelectedTheme({ ...selectedTheme, pageBackground: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs font-mono border rounded-md focus:outline-none focus:ring-1 focus:ring-primary text-black"
                    placeholder="#ffffff"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="flex items-center gap-2 p-3 rounded-lg border bg-muted/20">
                  <input
                    id="primary"
                    type="color"
                    value={selectedTheme.primary}
                    onChange={(e) => setSelectedTheme({ ...selectedTheme, primary: e.target.value })}
                    className="w-10 h-10 rounded-full border-none p-0 cursor-pointer shadow-sm hover:scale-110 transition-transform flex-shrink-0"
                    style={{ backgroundColor: selectedTheme.primary }}
                  />
                  <div className="flex-1 min-w-0">
                    <Label htmlFor="primary" className="text-xs font-medium mb-1 block text-black">
                      Primary
                    </Label>
                    <input
                      type="text"
                      value={selectedTheme.primary}
                      onChange={(e) => setSelectedTheme({ ...selectedTheme, primary: e.target.value })}
                      className="w-full px-2 py-1 text-xs font-mono border rounded focus:outline-none focus:ring-1 focus:ring-primary text-black"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 p-3 rounded-lg border bg-muted/20">
                  <input
                    id="accent"
                    type="color"
                    value={selectedTheme.accent}
                    onChange={(e) => setSelectedTheme({ ...selectedTheme, accent: e.target.value })}
                    className="w-10 h-10 rounded-full border-none p-0 cursor-pointer shadow-sm hover:scale-110 transition-transform flex-shrink-0"
                    style={{ backgroundColor: selectedTheme.accent }}
                  />
                  <div className="flex-1 min-w-0">
                    <Label htmlFor="accent" className="text-xs font-medium mb-1 block text-black">
                      Accent
                    </Label>
                    <input
                      type="text"
                      value={selectedTheme.accent}
                      onChange={(e) => setSelectedTheme({ ...selectedTheme, accent: e.target.value })}
                      className="w-full px-2 py-1 text-xs font-mono border rounded focus:outline-none focus:ring-1 focus:ring-primary text-black"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 p-3 rounded-lg border bg-muted/20">
                  <input
                    id="background"
                    type="color"
                    value={selectedTheme.background}
                    onChange={(e) => setSelectedTheme({ ...selectedTheme, background: e.target.value })}
                    className="w-10 h-10 rounded-full border-none p-0 cursor-pointer shadow-sm hover:scale-110 transition-transform flex-shrink-0"
                    style={{ backgroundColor: selectedTheme.background }}
                  />
                  <div className="flex-1 min-w-0">
                    <Label htmlFor="background" className="text-xs font-medium mb-1 block text-black">
                      Cell Bg
                    </Label>
                    <input
                      type="text"
                      value={selectedTheme.background}
                      onChange={(e) => setSelectedTheme({ ...selectedTheme, background: e.target.value })}
                      className="w-full px-2 py-1 text-xs font-mono border rounded focus:outline-none focus:ring-1 focus:ring-primary text-black"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t pt-6">
            <Label className="text-base font-semibold mb-3 block text-black">Custom Pattern Icon</Label>
            <p className="text-xs text-black/70 mb-3">
              Draw an icon that will appear on the sides of your journal <br /> (available on desktop only)
            </p>
            <div className="flex gap-3">
              <div className="flex-1">
                <canvas
                  ref={canvasRef}
                  width={100}
                  height={100}
                  className="w-full border-2 rounded-lg bg-white"
                  style={{ aspectRatio: "1/1", maxWidth: "200px", cursor: "cell" }}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />
              </div>
              <div className="flex flex-col gap-2">
                <div>
                  <Label className="text-xs text-black mb-1 block">Color</Label>
                  <input
                    type="color"
                    value={patternColor}
                    onChange={(e) => setPatternColor(e.target.value)}
                    className="w-12 h-12 rounded-full border-none p-0 cursor-pointer"
                  />
                </div>
                <Button variant="outline" size="sm" onClick={clearPattern} className="text-xs bg-transparent">
                  Clear
                </Button>
              </div>
            </div>
          </div>

          <div
            className="p-6 rounded-lg border-2 transition-all"
            style={{
              backgroundColor: selectedTheme.background,
              borderColor: selectedTheme.primary,
            }}
          >
            <p className="text-sm font-medium mb-2 text-black">Preview</p>
            <div className="grid grid-cols-7 gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <div
                  key={day}
                  className="aspect-square rounded-lg border-2 flex items-center justify-center transition-all hover:scale-105"
                  style={{
                    borderColor: day % 2 === 0 ? selectedTheme.primary : selectedTheme.accent,
                    backgroundColor: selectedTheme.background,
                  }}
                >
                  <span className="text-xs font-medium" style={{ color: selectedTheme.primary }}>
                    {day}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={handleReset}>
            Reset to Default
          </Button>
          <Button onClick={handleSave} className="gap-2">
            Apply Theme
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
