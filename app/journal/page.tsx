import { Suspense } from "react"
import { JournalCalendar } from "@/components/journal-calendar"

function JournalCalendarWrapper() {
  return <JournalCalendar />
}

export default function JournalPage() {
  return (
    <div className="min-h-screen">
      <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
        <JournalCalendarWrapper />
      </Suspense>
    </div>
  )
}
