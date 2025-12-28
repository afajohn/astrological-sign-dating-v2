# Email Verification Troubleshooting Guide

If email verification emails are not being sent, this guide will help you diagnose and fix the issue.

## Quick Checklist

1. ✅ **Supabase Email Settings** - Check if email verification is enabled
2. ✅ **Email Provider Configuration** - Verify your email provider is set up
3. ✅ **Email Templates** - Check if confirmation email template exists
4. ✅ **Rate Limiting** - Check if you've hit email rate limits
5. ✅ **Spam Folder** - Always check spam/junk folder first

## Step-by-Step Diagnosis

### 1. Check Supabase Dashboard Settings

Go to your Supabase Dashboard → **Authentication** → **Settings** → **Email Auth**

**Required Settings:**
- ✅ **Enable email confirmations**: Should be **ON**
- ✅ **Secure email change**: Optional, but recommended
- ✅ **Email provider**: Should be configured (see below)

### 2. Configure Email Provider

Supabase supports multiple email providers:

#### Option A: Use Supabase Built-in Email (Limited)

**Limitations:**
- **3 emails per hour** per project (free tier)
- **50 emails per hour** (Pro tier)
- Emails sent from `noreply@mail.app.supabase.io`

**To Enable:**
1. Go to **Authentication** → **Email Templates**
2. Ensure "Confirm signup" template exists
3. No additional configuration needed

#### Option B: Use Custom SMTP (Recommended for Production)

**Why Use Custom SMTP:**
- Higher email limits
- Custom sender address
- Better deliverability
- Professional branding

**Setup Steps:**
1. Go to **Project Settings** → **Auth** → **SMTP Settings**
2. Enter your SMTP credentials:
   - **Host**: e.g., `smtp.gmail.com`, `smtp.sendgrid.net`
   - **Port**: e.g., `587` (TLS) or `465` (SSL)
   - **User**: Your SMTP username/email
   - **Password**: Your SMTP password or app password
   - **Sender email**: The email address that sends verification emails
   - **Sender name**: Display name (e.g., "AstroDating")

**Popular SMTP Providers:**
- **Gmail**: Use App Password (not regular password)
- **SendGrid**: Free tier: 100 emails/day
- **Mailgun**: Free tier: 5,000 emails/month
- **AWS SES**: Very cheap, requires setup
- **Resend**: Developer-friendly, good free tier

### 3. Check Email Templates

1. Go to **Authentication** → **Email Templates**
2. Find the **"Confirm signup"** template
3. Ensure it's enabled and properly formatted
4. The default template includes: `{{ .ConfirmationURL }}`

**Customize Template (Optional):**
```html
<h2>Welcome to AstroDating!</h2>
<p>Click the link below to verify your email address:</p>
<p><a href="{{ .ConfirmationURL }}">Verify Email Address</a></p>
<p>Or copy and paste this URL: {{ .ConfirmationURL }}</p>
```

### 4. Check Rate Limits

**Free Tier Limits:**
- 3 emails per hour per project
- If you've sent 3 test emails, wait 1 hour before testing again

**To Check:**
1. Go to **Logs** → **Auth Logs**
2. Look for email sending attempts
3. Check for rate limit errors

### 5. Test Email Configuration

**Manual Test:**
1. Go to **Authentication** → **Users**
2. Create a test user manually
3. Check if confirmation email is sent
4. Check **Logs** → **Auth Logs** for email sending status

**Using Supabase CLI:**
```bash
supabase auth test-email <email@example.com>
```

### 6. Check Application Code

The app code logs sign-up responses. Check your console/logs for:

```javascript
Sign-up response: {
  hasUser: true,
  hasSession: false,
  userId: "...",
  emailConfirmed: null,  // null means not confirmed
  error: undefined
}
```

**What to Look For:**
- If `hasSession: true` → Email confirmation is **disabled** in Supabase settings
- If `emailConfirmed: null` → Email confirmation is **required** but email may not have been sent
- If `error` is present → Check error message for clues

### 7. Common Issues & Solutions

#### Issue: "No email received after 10+ minutes"

**Possible Causes:**
1. Email confirmation is disabled in Supabase settings
2. SMTP not configured (using built-in with rate limit hit)
3. Email went to spam folder
4. Wrong email address entered

**Solutions:**
1. Check Supabase Dashboard → **Auth** → **Settings** → **Enable email confirmations**: ON
2. Configure custom SMTP provider
3. Check spam folder
4. Verify email address is correct

#### Issue: "Session created immediately (no email sent)"

**Cause:** Email confirmation is **disabled** in Supabase settings.

**Solution:**
1. Go to **Authentication** → **Settings** → **Email Auth**
2. Enable **"Enable email confirmations"**
3. Users will now need to verify email before accessing the app

#### Issue: "Rate limit exceeded"

**Cause:** Using built-in Supabase email and exceeded 3 emails/hour limit.

**Solution:**
1. Wait 1 hour, or
2. Configure custom SMTP provider (recommended)

#### Issue: "SMTP authentication failed"

**Cause:** Invalid SMTP credentials.

**Solution:**
1. Double-check username and password
2. For Gmail: Use App Password (not regular password)
3. Ensure 2FA is enabled if using Gmail App Password
4. Check SMTP host and port settings

### 8. Debugging Steps

**Enable Detailed Logging:**
1. Check browser/React Native console for sign-up logs
2. Check Supabase Dashboard → **Logs** → **Auth Logs**
3. Look for email sending attempts and errors

**Test Email Manually:**
1. Go to Supabase Dashboard → **Authentication** → **Users**
2. Find your test user
3. Click **"Send password reset"** or **"Send magic link"** to test email delivery
4. If these work but confirmation email doesn't, check email template configuration

### 9. Recommended Configuration for Production

**For Production Apps:**
1. ✅ **Enable email confirmations**
2. ✅ **Use custom SMTP** (SendGrid, Mailgun, AWS SES, or Resend)
3. ✅ **Customize email templates** with your branding
4. ✅ **Set custom sender email** (e.g., `noreply@astrodating.com`)
5. ✅ **Monitor email logs** regularly

### 10. Quick Fix: Disable Email Verification (Development Only)

**⚠️ WARNING: Only for development/testing!**

If you want to skip email verification during development:

1. Go to **Authentication** → **Settings** → **Email Auth**
2. **Disable** "Enable email confirmations"
3. Users will be signed in immediately after sign-up

**Remember to re-enable this for production!**

## Still Not Working?

1. Check Supabase Status: https://status.supabase.com/
2. Review Supabase Auth Docs: https://supabase.com/docs/guides/auth
3. Check your Supabase project logs: **Dashboard** → **Logs** → **Auth Logs**
4. Verify your email address is not blocked or filtered

## Testing Checklist

- [ ] Email confirmations enabled in Supabase Dashboard
- [ ] SMTP configured OR built-in email not rate-limited
- [ ] Email template exists and is enabled
- [ ] Test email received (check spam folder)
- [ ] Email link works and confirms account
- [ ] User can sign in after email confirmation

