# Maus Web Call Test (PWA + Web Push)

A small proof-of-concept to test whether iPhone Home Screen web push notifications arrive while the PWA is in the background. It also opens a custom incoming-call screen after the user taps the notification.

## Important limitations

- This is a **push alert + call-screen prototype**, not a real voice-call implementation. Answer currently changes demo UI only; connect your LiveKit/WebRTC room and signalling later.
- iOS PWA Web Push can show a system notification, but it cannot force a WhatsApp-style full-screen incoming call UI over another app, and it is not equivalent to native PushKit + CallKit.
- iPhone requirements: iOS 16.4+, HTTPS, Safari **Add to Home Screen**, open the installed PWA, and explicitly grant notification permission.
- For the first test, send the push from the server while the PWA is installed. Keep the browser tab and app permissions configured.

## Run locally / deploy

1. Install Node.js 18+.
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env`.
4. Run `npm run keys`; copy the printed VAPID values into `.env`.
5. Set `VAPID_SUBJECT=mailto:you@example.com` in `.env`.
6. Run `npm start`.
7. Put it behind HTTPS (Dokploy + domain + TLS/Let's Encrypt). Do not expose the app over plain HTTP for iPhone push testing.
8. Open the HTTPS URL in Safari on iPhone → Share → Add to Home Screen → launch the Home Screen icon → Enable push notifications.
9. Tap **Simulate fake incoming call** to preview the call screen while the PWA is open. Tap **Send incoming-call push to iPhone** to send a push alert; test it while using another app, then tap the notification to open the call screen. Answer/Decline are demo controls only; no audio/LiveKit session is connected.

## Send a test incoming-call alert

```bash
curl -X POST https://YOUR-DOMAIN/api/send-call \
  -H 'Content-Type: application/json' \
  -d '{"agent":"Maus Assistant","callId":"demo-001"}'
```

## OpenMausBot integration

When your bot emits an incoming-call event, POST to `/api/send-call` with `{ "agent": "Agent name", "callId": "unique-call-id" }`. Secure this endpoint with an authentication token before using it outside a private test environment. The sample is intentionally minimal and stores subscriptions in memory; they are lost when the server restarts. Add persistent storage and authentication before production use.
