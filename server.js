import 'dotenv/config';
import express from 'express';
import webpush from 'web-push';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));
const subscriptions = new Map();
const configured = Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (configured) {
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
}
app.get('/api/config', (_req, res) => res.json({ configured, publicKey: process.env.VAPID_PUBLIC_KEY || '' }));
app.post('/api/subscribe', (req, res) => {
  if (!req.body?.endpoint || !req.body?.keys) return res.status(400).json({ error: 'Invalid push subscription' });
  subscriptions.set(req.body.endpoint, req.body);
  res.json({ ok: true, subscribers: subscriptions.size });
});
app.post('/api/send-call', async (req, res) => {
  if (!configured) return res.status(503).json({ error: 'VAPID keys are not configured. Run npm run keys and add them to .env.' });
  const agent = String(req.body?.agent || 'OpenMausBot Agent').slice(0, 80);
  const callId = String(req.body?.callId || `call-${Date.now()}`).slice(0, 100);
  const payload = JSON.stringify({ title: 'Incoming agent call', body: `${agent} is calling you`, agent, callId, url: `/?call=${encodeURIComponent(callId)}&agent=${encodeURIComponent(agent)}` });
  let sent = 0; let failed = 0;
  for (const [endpoint, subscription] of subscriptions) {
    try { await webpush.sendNotification(subscription, payload, { TTL: 60, urgency: 'high' }); sent++; }
    catch (err) { failed++; if (err.statusCode === 404 || err.statusCode === 410) subscriptions.delete(endpoint); }
  }
  res.json({ ok: true, sent, failed, subscribers: subscriptions.size });
});
app.post('/api/test-message', async (req, res) => {
  if (!configured) return res.status(503).json({ error: 'VAPID keys are not configured.' });
  const payload = JSON.stringify({ title: 'OpenMausBot test', body: 'Push notification test successful.', url: '/' });
  let sent = 0; let failed = 0;
  for (const [endpoint, subscription] of subscriptions) {
    try { await webpush.sendNotification(subscription, payload, { TTL: 60 }); sent++; }
    catch (err) { failed++; if (err.statusCode === 404 || err.statusCode === 410) subscriptions.delete(endpoint); }
  }
  res.json({ ok: true, sent, failed, subscribers: subscriptions.size });
});
app.get('/health', (_req, res) => res.json({ ok: true, subscribers: subscriptions.size, vapidConfigured: configured }));
const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () => console.log(`Maus Web Call Test listening on ${port}`));
