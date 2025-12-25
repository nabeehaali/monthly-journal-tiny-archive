"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Mail, Loader2, CheckCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface SaveCalendarDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SaveCalendarDialog({ open, onOpenChange }: SaveCalendarDialogProps) {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [error, setError] = useState("")

  async function handleSendLink() {
    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const supabase = createClient()

      // Check if user is already authenticated with this email
      const { data: { session } } = await supabase.auth.getSession()
      const isAlreadyAuthenticated = session?.user?.email === email

      console.log("[v0] Sending magic link to:", email)
      console.log("[v0] Already authenticated:", isAlreadyAuthenticated)

      // Set flag to sync data after authentication (if not already authenticated)
      if (!isAlreadyAuthenticated) {
        localStorage.setItem("needs-sync", "true")
      } else {
        // If already authenticated, sync data immediately
        console.log("[v0] User already authenticated, syncing data now...")
        await syncAllLocalDataToCloud()
      }

      const { error: authError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (authError) throw authError

      console.log("[v0] Magic link sent successfully. Data will sync after authentication.")
      setEmailSent(true)
    } catch (err: any) {
      console.error("[v0] Error sending magic link:", err)
      setError(err.message || "Failed to send magic link. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  async function syncAllLocalDataToCloud() {
    const supabase = createClient()
    let totalEntriesSynced = 0

    try {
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
            }
          }
        }
      }

      console.log(`[v0] Sync complete! Synced ${totalEntriesSynced} entries total`)
    } catch (error) {
      console.error("[v0] Error syncing data:", error)
      throw error
    }
  }

  function handleClose() {
    setEmail("")
    setEmailSent(false)
    setError("")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Save Your Calendar</DialogTitle>
          <DialogDescription className="text-base">
            {emailSent
              ? "Check your email for a magic link. Click the link on this device first to save your calendar, then you can access it from any other device."
              : "Enter your email to receive a magic link. You can access and edit your calendar from any device."}
          </DialogDescription>
        </DialogHeader>

        {emailSent ? (
          <div className="flex flex-col items-center gap-4 py-6">
            <CheckCircle className="h-16 w-16 text-green-600 animate-in zoom-in duration-300" />
            <p className="text-center text-muted-foreground">
              We sent a magic link to <strong>{email}</strong>
            </p>
            <p className="text-sm text-center text-muted-foreground">
              Click the link in your email on this device first to save your calendar to the cloud. Then you can access it from any other device.
            </p>
            <Button onClick={handleClose} className="mt-4">
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendLink()}
                  className="pl-10"
                  disabled={isLoading}
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
            </div>

            <Button onClick={handleSendLink} disabled={isLoading} className="w-full gap-2">
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  Send Magic Link
                </>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
