"use client"

import { useState } from "react"
import { CalendarCell } from "@/components/calendar-cell"
import { EntryEditorDialog } from "@/components/entry-editor-dialog"
import type { MonthTheme } from "@/components/theme-customizer"

interface CalendarGridProps {
  year: number
  month: number
  entries: Map<number, any>
  onEntryUpdate: () => void
  isLoading: boolean
  theme?: MonthTheme | null
}

export function CalendarGrid({ year, month, entries, onEntryUpdate, isLoading, theme }: CalendarGridProps) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [justSavedDay, setJustSavedDay] = useState<number | null>(null)

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  console.log("[v0] CalendarGrid - year:", year, "month:", month, "firstDay:", firstDay, "daysInMonth:", daysInMonth)

  const days = Array.from({ length: firstDay }, () => null).concat(Array.from({ length: daysInMonth }, (_, i) => i + 1))

  console.log("[v0] Days array:", days)

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  const isFutureDate = (day: number) => {
    const today = new Date()
    const cellDate = new Date(year, month, day)
    today.setHours(0, 0, 0, 0)
    cellDate.setHours(0, 0, 0, 0)
    return cellDate > today
  }

  const handleSave = (day: number) => {
    setJustSavedDay(day)
    onEntryUpdate()
    setTimeout(() => setJustSavedDay(null), 700)
  }

  const cardStyle = theme
    ? {
        backgroundColor: theme.background,
        borderColor: theme.primary,
        transition: "all 0.3s ease",
      }
    : {}

  return (
    <>
      <div
        className="bg-card rounded-lg border shadow-sm p-3 sm:p-4 md:p-6 transition-all duration-300"
        style={cardStyle}
      >
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 sm:mb-4">
          {weekDays.map((day) => (
            <div
              key={day}
              className="text-center text-xs sm:text-sm font-medium py-1 sm:py-2 transition-colors duration-300"
              style={theme ? { color: theme.primary } : {}}
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-2 md:gap-3">
          {days.map((day, index) => (
            <CalendarCell
              key={index}
              day={day}
              entry={day ? entries.get(day) : undefined}
              onClick={() => day && !isFutureDate(day) && setSelectedDay(day)}
              isLoading={isLoading}
              isFuture={day ? isFutureDate(day) : false}
              justSaved={day === justSavedDay}
              theme={theme}
            />
          ))}
        </div>
      </div>

      {selectedDay && (
        <EntryEditorDialog
          day={selectedDay}
          month={month}
          year={year}
          existingEntry={entries.get(selectedDay)}
          onClose={() => setSelectedDay(null)}
          onSave={() => handleSave(selectedDay)}
        />
      )}
    </>
  )
}
