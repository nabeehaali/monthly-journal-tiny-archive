# Customizing Supabase Magic Link Email

To customize the magic link email that users receive, follow these steps:

## Steps to Update Email Template

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project (oddacqfcvrikwgbxcpjj)
3. Navigate to **Authentication** > **Email Templates** in the left sidebar
4. Find the **Magic Link** template
5. Click **Edit** on the Magic Link template
6. Replace the email content with the custom message below

## Custom Email Template

### Subject Line
```
Access Your Calendar on My Tiny Archive
```

### Email Body (HTML)
```html
<h2>Welcome to My Tiny Archive!</h2>

<p>Follow this link to see your calendar on My Tiny Archive:</p>

<p><a href="{{ .ConfirmationURL }}" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 6px; font-weight: 600;">View My Calendar</a></p>

<p>Or copy and paste this link into your browser:</p>
<p style="word-break: break-all; color: #666;">{{ .ConfirmationURL }}</p>

<p style="margin-top: 20px;">Thank you for using this website, I hope you enjoy it!</p>

<p style="color: #999; font-size: 12px; margin-top: 32px;">If you didn't request this email, you can safely ignore it.</p>
```

## Available Template Variables

- `{{ .ConfirmationURL }}` - The magic link URL that logs the user in
- `{{ .Token }}` - A 6-digit OTP (if you want to use that instead)
- `{{ .TokenHash }}` - Hashed version of the token
- `{{ .SiteURL }}` - Your site's URL

## Note

Email template changes in Supabase take effect immediately for all new emails sent.
