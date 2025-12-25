import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")
  const origin = requestUrl.origin

  console.log("[v0] Auth callback - code exists:", !!code)

  if (code) {
    const cookieStore = await cookies()

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
            } catch (error) {
              console.error("[v0] Error setting cookies:", error)
            }
          },
        },
      },
    )

    // Exchange the code for a session
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    console.log("[v0] Auth callback - session created:", !!data.session)
    console.log("[v0] Auth callback - user id:", data.session?.user?.id)
    console.log("[v0] Auth callback - error:", error)

    if (!error && data.session) {
      const response = NextResponse.redirect(`${origin}/journal?auth=success`)

      // Ensure cookies are set in the response
      const cookies = await supabase.auth.getSession()

      return response
    }
  }

  // If there's an error or no code, redirect to home
  return NextResponse.redirect(`${origin}/`)
}
