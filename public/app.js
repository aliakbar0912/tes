const $ = id => document.getElementById(id);
let currentCall = null;
function b64ToBytes(base64) { const pad = '='.repeat((4 - base64.length % 4) % 4); const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...raw].map(c => c.charCodeAt(0))); }
function setStatus(message, ok=false) { $('status').textContent = message; $('dot').className = ok ? 'dot ok' : 'dot'; }
function showCall(agent, callId) { currentCall = {agent, callId}; $('agentName').textContent = agent || 'OpenMausBot Agent'; $('home').classList.add('hidden'); $('incoming').classList.remove('hidden'); $('callResult').textContent = 'Prototype UI only — voice is not connected yet.'; }
function showHome() { $('incoming').classList.add('hidden'); $('home').classList.remove('hidden'); }
async function init() {
  if ('serviceWorker' in navigator) await navigator.serviceWorker.register('/sw.js');
  const params = new URLSearchParams(location.search);
  if (params.has('call')) showCall(params.get('agent') || 'OpenMausBot Agent', params.get('call'));
  try {
    const r = await fetch('/api/config'); const cfg = await r.json();
    if (!cfg.configured) { setStatus('Server VAPID keys not configured'); return; }
    $('testPush').disabled = false;
    const reg = await navigator.serviceWorker.ready;
    const existing = await reg.pushManager.getSubscription();
    if (existing) { await saveSubscription(existing); $('subState').textContent = 'Subscribed on this device'; setStatus('Push notifications ready', true); }
    else setStatus('Ready — enable notifications');
  } catch (e) { setStatus('Could not reach push server'); }
}
async function saveSubscription(sub) { const r = await fetch('/api/subscribe', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sub)}); if (!r.ok) throw new Error('Could not save subscription'); }
$('enable').addEventListener('click', async () => {
  try {
    if (!('Notification' in window) || !('PushManager' in window)) throw new Error('Web Push is not supported in this browser. On iPhone, install this app to Home Screen and open it from there.');
    const permission = await Notification.requestPermission(); if (permission !== 'granted') throw new Error('Notification permission was not granted.');
    const cfg = await (await fetch('/api/config')).json(); if (!cfg.configured) throw new Error('VAPID keys missing on server.');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:b64ToBytes(cfg.publicKey)});
    await saveSubscription(sub); $('subState').textContent = 'Subscribed on this device'; $('testPush').disabled = false; setStatus('Push notifications enabled', true);
  } catch(e) { alert(e.message); }
});
$('testPush').addEventListener('click', async () => { try { const r = await fetch('/api/test-message',{method:'POST'}); const d=await r.json(); if(!r.ok) throw new Error(d.error); alert(`Test push sent to ${d.sent} device(s). Keep this PWA installed and allow notifications.`); } catch(e) { alert(e.message); } });
$('installHelp').addEventListener('click',()=>alert('On iPhone: open this HTTPS website in Safari → Share → Add to Home Screen → open the installed icon → tap Enable push notifications.'));
$('answer').addEventListener('click',()=>{ $('callResult').textContent='Answered in demo UI. Actual voice needs your LiveKit/WebRTC connection to be integrated.'; $('answer').textContent='Connected (demo)'; $('answer').disabled=true; });
$('decline').addEventListener('click',()=>{ history.replaceState({},'', '/'); showHome(); });
init().catch(e=>setStatus(e.message));
