"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, LogOut, Cloud, CloudOff, Save } from "lucide-react"
import { CalendarGrid } from "@/components/calendar-grid"
import { ThemeCustomizer, type MonthTheme } from "@/components/theme-customizer"
import { SaveCalendarDialog } from "@/components/save-calendar-dialog"
import { createClient } from "@/lib/supabase/client"
import { getAccessibleTextColor } from "@/lib/color-contrast"
import { useSearchParams } from "next/navigation"

export function JournalCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [entries, setEntries] = useState<Map<number, any>>(new Map())
  const [isLoading, setIsLoading] = useState(true)
  const [monthTheme, setMonthTheme] = useState<MonthTheme | null>(null)
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [syncStatus, setSyncStatus] = useState<"synced" | "local" | "syncing">("local")
  const calendarRef = useRef<HTMLDivElement>(null)
  const searchParams = useSearchParams()

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  useEffect(() => {
    checkAuth()

    if (searchParams.get("auth") === "success") {
      console.log("[v0] Auth success detected, will sync data")
      localStorage.setItem("needs-sync", "true")
    }

    const supabase = createClient()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("[v0] Auth state changed:", event, "session exists:", !!session)
      console.log("[v0] User ID:", session?.user?.id)
      setIsAuthenticated(!!session)
      setUserEmail(session?.user?.email || null)

      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        console.log("[v0] User authenticated, checking for data to sync")
        
        // Check if there's any local data that needs syncing
        const hasLocalData = checkForLocalData()
        const needsSync = localStorage.getItem("needs-sync")

        // Sync local data if:
        // 1. needs-sync flag is set, OR
        // 2. There's local data and we should merge it with cloud data
        if (needsSync || hasLocalData) {
          console.log("[v0] Syncing all local data to cloud...")
          await syncAllLocalDataToCloud()
          if (needsSync) {
            localStorage.removeItem("needs-sync")
          }
        }

        await loadEntries()
      } else if (!session) {
        setSyncStatus("local")
        loadFromLocalStorage(`journal-${year}-${month + 1}`)
        setIsLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [searchParams])

  useEffect(() => {
    loadEntries()
    loadTheme()
  }, [year, month, isAuthenticated])

  useEffect(() => {
    if (monthTheme?.pageBackground) {
      document.body.style.backgroundColor = monthTheme.pageBackground
      document.body.style.transition = "background-color 0.5s ease"
      const textColor = getAccessibleTextColor(monthTheme.pageBackground)
      document.body.style.color = textColor
    } else {
      document.body.style.backgroundColor = ""
      document.body.style.color = ""
    }

    return () => {
      document.body.style.backgroundColor = ""
      document.body.style.color = ""
    }
  }, [monthTheme])

  async function checkAuth() {
    try {
      const supabase = createClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()
      setIsAuthenticated(!!session)
      setUserEmail(session?.user?.email || null)
    } catch (error) {
      console.error("Error checking auth:", error)
    }
  }

  async function loadEntries() {
    setIsLoading(true)
    const storageKey = `journal-${year}-${month + 1}`

    if (isAuthenticated) {
      try {
        setSyncStatus("syncing")
        const supabase = createClient()

        console.log("[v0] Loading from Supabase for", year, month + 1)
        const { data, error } = await supabase
          .from("user_calendars")
          .select("*")
          .eq("year", year)
          .eq("month", month + 1)

        if (error) {
          console.error("[v0] Error loading from Supabase:", error)
          throw error
        }

        const entriesMap = new Map()
        if (data && data.length > 0) {
          console.log("[v0] Loaded", data.length, "entries from Supabase")
          for (const entry of data) {
            entriesMap.set(entry.day, {
              type: entry.entry_type,
              image_url: entry.image_url,
              drawing_data: entry.drawing_data,
              text_content: entry.text_content,
              text_font: entry.text_font,
            })
          }
        } else {
          console.log("[v0] No entries found in Supabase for this month")
        }

        // Merge with local data if it exists (local data takes precedence for conflicts)
        const localData = localStorage.getItem(storageKey)
        if (localData) {
          try {
            const localEntries = JSON.parse(localData)
            console.log("[v0] Merging with local data:", Object.keys(localEntries).length, "entries")
            for (const [day, entry] of Object.entries(localEntries) as [string, any][]) {
              // Only add local entries that don't exist in cloud, or if we want to prefer local
              // For now, we'll merge and let cloud data take precedence, but sync local data
              if (!entriesMap.has(Number.parseInt(day))) {
                entriesMap.set(Number.parseInt(day), entry)
              }
            }
          } catch (error) {
            console.error("[v0] Error parsing local data:", error)
          }
        }

        // Store merged data back to localStorage
        const dataToStore: Record<number, any> = {}
        entriesMap.forEach((value, key) => {
          dataToStore[key] = value
        })
        localStorage.setItem(storageKey, JSON.stringify(dataToStore))

        setEntries(entriesMap)
        setSyncStatus("synced")
      } catch (error) {
        console.error("[v0] Error loading from Supabase:", error)
        loadFromLocalStorage(storageKey)
        setSyncStatus("local")
      }
    } else {
      loadFromLocalStorage(storageKey)
      setSyncStatus("local")
    }
    setIsLoading(false)
  }

  async function syncLocalToCloud(storageKey: string) {
    const stored = localStorage.getItem(storageKey)
    console.log("[v0] syncLocalToCloud - storageKey:", storageKey)
    console.log("[v0] syncLocalToCloud - stored data:", stored ? "exists" : "none")

    if (!stored) return

    try {
      const data = JSON.parse(stored)
      console.log("[v0] syncLocalToCloud - parsed data:", data)
      console.log("[v0] syncLocalToCloud - entries count:", Object.keys(data).length)

      const supabase = createClient()

      for (const [day, entry] of Object.entries(data) as [string, any][]) {
        console.log("[v0] syncLocalToCloud - syncing day:", day, "type:", entry.type)

        const { error } = await supabase.from("user_calendars").upsert(
          {
            year,
            month: month + 1,
            day: Number.parseInt(day),
            entry_type: entry.type,
            image_url: entry.image_url,
            drawing_data: entry.drawing_data,
            text_content: entry.text_content,
            text_font: entry.text_font,
          },
          {
            onConflict: "user_id,year,month,day",
          },
        )

        if (error) {
          console.error("[v0] syncLocalToCloud - error syncing day", day, ":", error)
        } else {
          console.log("[v0] syncLocalToCloud - successfully synced day:", day)
        }
      }

      console.log("[v0] syncLocalToCloud - sync complete")
    } catch (error) {
      console.error("[v0] syncLocalToCloud - error:", error)
    }
  }

  function loadFromLocalStorage(storageKey: string) {
    const stored = localStorage.getItem(storageKey)
    if (stored) {
      try {
        const data = JSON.parse(stored)
        const entriesMap = new Map()
        Object.entries(data).forEach(([day, entry]) => {
          entriesMap.set(Number.parseInt(day), entry)
        })
        setEntries(entriesMap)
      } catch (error) {
        console.error("Error loading entries from localStorage:", error)
      }
    } else {
      setEntries(new Map())
    }
  }

  function loadTheme() {
    const themeKey = `journal-theme-${year}-${month + 1}`
    const stored = localStorage.getItem(themeKey)
    if (stored) {
      try {
        setMonthTheme(JSON.parse(stored))
      } catch (error) {
        console.error("Error loading theme:", error)
        setMonthTheme(null)
      }
    } else {
      setMonthTheme(null)
    }
  }

  function handleThemeChange(theme: MonthTheme) {
    const themeKey = `journal-theme-${year}-${month + 1}`
    localStorage.setItem(themeKey, JSON.stringify(theme))
    setMonthTheme(theme)
  }

  async function handleLogout() {
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
      setIsAuthenticated(false)
      setUserEmail(null)
      setSyncStatus("local")
    } catch (error) {
      console.error("Error logging out:", error)
    }
  }

  function previousMonth() {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  function nextMonth() {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  function checkForLocalData(): boolean {
    // Check if there's any local calendar data stored
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith("journal-") && !key.includes("theme")) {
        const stored = localStorage.getItem(key)
        if (stored) {
          try {
            const data = JSON.parse(stored)
            if (Object.keys(data).length > 0) {
              console.log("[v0] Found local data in", key)
              return true
            }
          } catch (error) {
            // Ignore parse errors
          }
        }
      }
    }
    return false
  }

  async function syncAllLocalDataToCloud() {
    console.log("[v0] Starting sync of all local data to cloud")
    const supabase = createClient()
    let totalEntriesSynced = 0

    try {
      setSyncStatus("syncing")

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key?.startsWith("journal-") && !key.includes("theme")) {
          const match = key.match(/journal-(\d+)-(\d+)/)
          if (!match) continue

          const syncYear = Number.parseInt(match[1])
          const syncMonth = Number.parseInt(match[2])
          const stored = localStorage.getItem(key)

          if (!stored) continue

          const data = JSON.parse(stored)
          const entryCount = Object.keys(data).length
          console.log(`[v0] Syncing ${key} with ${entryCount} entries`)

          for (const [day, entry] of Object.entries(data) as [string, any][]) {
            const { error } = await supabase.from("user_calendars").upsert(
              {
                year: syncYear,
                month: syncMonth,
                day: Number.parseInt(day),
                entry_type: entry.type,
                image_url: entry.image_url,
                drawing_data: entry.drawing_data,
                text_content: entry.text_content,
                text_font: entry.text_font,
              },
              {
                onConflict: "user_id,year,month,day",
              },
            )

            if (error) {
              console.error(`[v0] Error syncing day ${day}:`, error)
            } else {
              totalEntriesSynced++
              console.log(`[v0] Synced day ${day} successfully`)
            }
          }
        }
      }

      console.log(`[v0] Sync complete! Synced ${totalEntriesSynced} entries total`)
      setSyncStatus("synced")
    } catch (error) {
      console.error("[v0] Error syncing data:", error)
      setSyncStatus("local")
    }
  }

  async function syncPendingData() {
    console.log("[v0] syncPendingData is deprecated, using syncAllLocalDataToCloud instead")
  }

  const monthName = currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const completedDays = entries.size
  const isComplete = completedDays === daysInMonth
  const textColor = monthTheme?.pageBackground ? getAccessibleTextColor(monthTheme.pageBackground) : undefined

  const saveButtonColor = monthTheme?.pageBackground || "#2563eb"
  const saveButtonTextColor = monthTheme?.pageBackground ? getAccessibleTextColor(monthTheme.pageBackground) : "#ffffff"

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex flex-col lg:flex-row items-center justify-between mb-6 lg:mb-8 gap-4 relative">
        {/* Left pattern */}
        {monthTheme?.patternData && (
          <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full mr-4 hidden lg:block">
            <img
              src={monthTheme.patternData || "/placeholder.svg"}
              alt="Pattern decoration"
              className="w-16 h-16 opacity-60"
              style={{ imageRendering: "crisp-edges" }}
            />
          </div>
        )}

        <h1
          className="text-2xl md:text-3xl lg:text-4xl font-bold text-balance text-center lg:text-left"
          style={textColor ? { color: textColor } : undefined}
        >
          My Tiny Archive
        </h1>

        <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
          {isAuthenticated ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 transition-colors w-full sm:w-auto"
                title={`Signed in as ${userEmail}`}
                style={{
                  ["--hover-bg" as any]: monthTheme?.accent ? `${monthTheme.accent}20` : undefined,
                }}
                onMouseEnter={(e) => {
                  if (monthTheme?.accent) {
                    e.currentTarget.style.backgroundColor = `${monthTheme.accent}20`
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = ""
                }}
              >
                {syncStatus === "synced" ? (
                  <Cloud className="h-4 w-4 text-green-600" />
                ) : syncStatus === "syncing" ? (
                  <Cloud className="h-4 w-4 text-blue-600 animate-pulse" />
                ) : (
                  <CloudOff className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="text-sm">
                  {syncStatus === "synced" ? "Synced" : syncStatus === "syncing" ? "Syncing..." : "Local"}
                </span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="gap-2 transition-colors w-full sm:w-auto"
                onMouseEnter={(e) => {
                  if (monthTheme?.accent) {
                    e.currentTarget.style.backgroundColor = `${monthTheme.accent}20`
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = ""
                }}
              >
                <LogOut className="h-4 w-4" />
                <span className="text-sm">Logout</span>
              </Button>
            </>
          ) : (
            <Button
              variant="default"
              size="sm"
              onClick={() => setShowSaveDialog(true)}
              className="gap-2 transition-all"
              style={{
                backgroundColor: saveButtonColor,
                color: saveButtonTextColor,
              }}
              onMouseEnter={(e) => {
                if (monthTheme?.accent) {
                  e.currentTarget.style.backgroundColor = monthTheme.accent
                  e.currentTarget.style.color = getAccessibleTextColor(monthTheme.accent)
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = saveButtonColor
                e.currentTarget.style.color = saveButtonTextColor
              }}
            >
              <Save className="h-4 w-4" />
              <span className="text-sm">Save Your Calendar</span>
            </Button>
          )}
          <ThemeCustomizer
            year={year}
            month={month}
            onThemeChange={handleThemeChange}
            currentTheme={monthTheme || undefined}
            accentColor={monthTheme?.accent}
          />
        </div>

        {/* Right pattern */}
        {monthTheme?.patternData && (
          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full ml-4 hidden lg:block">
            <img
              src={monthTheme.patternData || "/placeholder.svg"}
              alt="Pattern decoration"
              className="w-16 h-16 opacity-60"
              style={{ imageRendering: "crisp-edges" }}
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={previousMonth}
          className="hover:scale-110 transition-all"
          onMouseEnter={(e) => {
            if (monthTheme?.accent) {
              e.currentTarget.style.backgroundColor = `${monthTheme.accent}20`
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = ""
          }}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-2xl font-semibold" style={textColor ? { color: textColor } : undefined}>
          {monthName}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={nextMonth}
          className="hover:scale-110 transition-all"
          onMouseEnter={(e) => {
            if (monthTheme?.accent) {
              e.currentTarget.style.backgroundColor = `${monthTheme.accent}20`
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = ""
          }}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <div className="text-sm" style={textColor ? { color: textColor, opacity: 0.7 } : undefined}>
          {completedDays} of {daysInMonth} days completed
        </div>
        {isComplete && (
          <div
            className="text-sm font-medium animate-in fade-in slide-in-from-right-2 duration-500"
            style={textColor ? { color: textColor } : undefined}
          >
            Month complete!
          </div>
        )}
      </div>

      <div ref={calendarRef}>
        <CalendarGrid
          year={year}
          month={month}
          entries={entries}
          onEntryUpdate={loadEntries}
          isLoading={isLoading}
          theme={monthTheme}
        />
      </div>

      <footer
        className="mt-12 text-center text-sm"
        style={textColor ? { color: textColor, opacity: 0.8 } : { opacity: 0.6 }}
      >
        <div>© 2026 Made with care by Nabeeha</div>
        <div className="mt-1">
          <a
            href="https://buymeacoffee.com/coffeebreakgames"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline transition-all"
            style={textColor ? { color: textColor } : undefined}
            onMouseEnter={(e) => {
              if (monthTheme?.accent) {
                e.currentTarget.style.color = monthTheme.accent
              }
            }}
            onMouseLeave={(e) => {
              if (textColor) {
                e.currentTarget.style.color = textColor
              } else {
                e.currentTarget.style.color = ""
              }
            }}
          >
            Buy me a coffee ☕
          </a>
        </div>
      </footer>

      <SaveCalendarDialog open={showSaveDialog} onOpenChange={setShowSaveDialog} />
    </div>
  )
}
