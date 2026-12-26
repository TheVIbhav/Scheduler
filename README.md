# My Week: setup (about 20 to 30 minutes)

You need Node.js 20 or newer, and free GitHub, Vercel and Google Cloud accounts.

## 1. Put the code online
1. Unzip, create a **private** GitHub repository and upload the folder's contents.
2. In Vercel, choose **Add New > Project**, import the repository and deploy.
3. Note your web address, e.g. `https://my-week-xyz.vercel.app`.

## 2. Set up Google
In console.cloud.google.com:
1. Create a project and enable **Google Calendar API**.
2. Set up the OAuth consent screen (External). Under Audience, **publish the app to "In production"**.
3. Create an **OAuth client ID** of type Web application, with this redirect URI:
   `https://YOUR-ADDRESS/api/auth/callback`
4. Copy the client ID and client secret.

## 3. Create the keys
In a terminal:

    npx web-push generate-vapid-keys
    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Run the second command twice (one value for each secret).

## 4. Add settings in Vercel (Settings > Environment Variables)
| Name | Value |
|---|---|
| GOOGLE_CLIENT_ID | from step 2 |
| GOOGLE_CLIENT_SECRET | from step 2 |
| ALLOWED_EMAIL | your Gmail address (only this one can sign in) |
| SESSION_SECRET | random value |
| CRON_SECRET | the other random value |
| NEXT_PUBLIC_VAPID_PUBLIC_KEY | public key from step 3 |
| VAPID_PRIVATE_KEY | private key from step 3 |

Redeploy.

## 5. Sign in once
Open your address and sign in. Google will warn that the app is unverified; since it is your own app, choose Advanced to continue.
The page shows a token. Add it as `GOOGLE_REFRESH_TOKEN` and redeploy.

## 6. Phone and reminders
- iPhone (iOS 16.4+): open in Safari > Share > **Add to Home Screen**, then open it from that icon.
- Android: Chrome menu > **Install app**.
- Sign in, tap **Turn on morning reminders**, add the text shown as `PUSH_PHONE` in Vercel and redeploy.
- Optional on laptop: do the same with `PUSH_LAPTOP`.

## Good to know
- The reminder arrives around 8 AM (7 to 9) in India or Boston. It uses the time zone in your Google Calendar settings, so update that when you travel.
- To edit or delete, tap an item; it opens in Google Calendar.
