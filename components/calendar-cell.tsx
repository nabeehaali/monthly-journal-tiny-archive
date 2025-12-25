"use client"

import { ImageIcon, PencilIcon, TypeIcon, Lock } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState, useEffect } from "react"
import type { MonthTheme } from "@/components/theme-customizer"

interface CalendarCellProps {
  day: number | null
  entry?: any
  onClick: () => void
  isLoading: boolean
  isFuture?: boolean
  justSaved?: boolean
  theme?: MonthTheme | null
}

export function CalendarCell({
  day,
  entry,
  onClick,
  isLoading,
  isFuture = false,
  justSaved = false,
  theme,
}: CalendarCellProps) {
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    if (justSaved) {
      setIsAnimating(true)
      const timer = setTimeout(() => setIsAnimating(false), 600)
      return () => clearTimeout(timer)
    }
  }, [justSaved])

  if (!day) {
    return <div className="aspect-square" />
  }

  const hasEntry = !!entry
  const getContent = () => {
    if (!entry) return null
    if (entry.entry_type === "image") return entry.image_url
    if (entry.entry_type === "drawing") return entry.drawing_data?.dataUrl || null
    if (entry.entry_type === "text") return entry.text_content
    return null
  }

  const content = getContent()

  const textFont = entry?.text_font || "font-sans"
  const fontStyles: Record<string, string> = {
    "font-sans": "font-sans",
    "font-serif": "font-serif",
    "font-mono": "font-mono",
    "font-handwriting": "font-[cursive]",
    "font-display": "font-[fantasy]",
  }

  const cellStyle = theme
    ? {
        borderColor: hasEntry ? theme.primary : theme.accent + "40",
        backgroundColor: hasEntry ? theme.primary + "0D" : theme.background,
        transition: "all 0.3s ease",
      }
    : {}

  return (
    <button
      onClick={onClick}
      disabled={isLoading || isFuture}
      style={cellStyle}
      className={cn(
        "aspect-square rounded-lg border-2 transition-all duration-300 relative overflow-hidden min-h-[70px] sm:min-h-[80px] w-full",
        !isFuture && "hover:scale-105 hover:shadow-lg active:scale-95",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        !theme && (hasEntry ? "bg-primary/5 border-primary/20" : "bg-background border-border"),
        isFuture && "opacity-40 cursor-not-allowed bg-muted/50",
        isLoading && "opacity-50 cursor-not-allowed",
        isAnimating && "animate-[pop-in_0.6s_ease-out]",
      )}
    >
      {isFuture ? (
        <div className="flex flex-col items-center justify-center h-full gap-1">
          <Lock className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          <span className="text-xs sm:text-sm font-medium text-muted-foreground">{day}</span>
        </div>
      ) : hasEntry && content ? (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center p-0.5 sm:p-1",
            isAnimating && "animate-[fade-in_0.4s_ease-out_0.2s_both]",
          )}
        >
          {entry.entry_type === "image" && (
            <div className="w-full h-full transition-all duration-300">
              <img
                src={content || "/placeholder.svg"}
                alt={`Entry for day ${day}`}
                className="w-full h-full object-cover rounded-md"
              />
            </div>
          )}
          {entry.entry_type === "drawing" && (
            <img
              src={content || "/placeholder.svg"}
              alt={`Drawing for day ${day}`}
              className="w-full h-full object-contain rounded-md bg-white"
            />
          )}
          {entry.entry_type === "text" && (
            <div
              className={cn(
                "w-full h-full flex items-center justify-center p-1 sm:p-2 text-[10px] sm:text-xs text-foreground/70 line-clamp-3 sm:line-clamp-4 overflow-hidden text-center",
                fontStyles[textFont],
              )}
            >
              {content}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-full p-1 sm:p-2">
          <span className={cn("text-xs sm:text-sm font-medium")} style={theme ? { color: theme.primary } : {}}>
            {day}
          </span>
        </div>
      )}

      {hasEntry && content && !isFuture && (
        <div className="absolute top-0.5 left-0.5 sm:top-1 sm:left-1 bg-background/90 backdrop-blur-sm rounded px-1 py-0.5 text-[10px] sm:text-xs font-medium shadow-sm">
          {day}
        </div>
      )}

      {hasEntry && content && !isFuture && (
        <div className="absolute bottom-0.5 right-0.5 sm:bottom-1 sm:right-1 bg-background/90 backdrop-blur-sm rounded p-0.5 sm:p-1 shadow-sm">
          {entry.entry_type === "image" && (
            <ImageIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" style={theme ? { color: theme.primary } : {}} />
          )}
          {entry.entry_type === "drawing" && (
            <PencilIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" style={theme ? { color: theme.primary } : {}} />
          )}
          {entry.entry_type === "text" && (
            <TypeIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" style={theme ? { color: theme.primary } : {}} />
          )}
        </div>
      )}
    </button>
  )
}
