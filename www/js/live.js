/* Canlı göstər — müştəri linklə çizimi canlı görür, iki tərəf bir-birini eşidir.
   Əlaqə və çizimin dəyişiklikləri: Firebase Realtime Database (pulsuz plan kifayətdir).
   Səs: WebRTC — birbaşa cihazdan cihaza (serverdən keçmir). Video yoxdur: yalnız çizimin məlumatı və kamera gedir.
   Firebase kitabxanası yalnız «Canlı göstər» işə düşəndə yüklənir. */
(function () {
  'use strict';
  // Google-un öz CDN-i; açılmasa — cdnjs (eyni kitabxana)
  const SDKS = [['https://www.gstatic.com/firebasejs/10.12.2/', '.js'], ['https://cdnjs.cloudflare.com/ajax/libs/firebase/10.12.0/', '.min.js']];
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  const AUDIO = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

  const loadJS = src => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.async = false;
    s.onload = ok; s.onerror = () => no(new Error('Kitabxana yüklənmədi: ' + src)); document.head.appendChild(s);
  });
  async function sdk() {
    if (window.firebase && window.firebase.initializeApp && window.firebase.database) return window.firebase;
    let last = null;
    for (const [base, ext] of SDKS) {
      try { if (!window.firebase || !window.firebase.initializeApp) await loadJS(base + 'firebase-app-compat' + ext);
        if (!window.firebase.auth) await loadJS(base + 'firebase-auth-compat' + ext);
        if (!window.firebase.database) await loadJS(base + 'firebase-database-compat' + ext);
        return window.firebase; } catch (e) { last = e; }
    }
    throw last || new Error('Firebase kitabxanası yüklənmədi');
  }

  // Firebase konsolundan köçürülən «firebaseConfig» (JSON və ya JS obyekt) — lazım olan açarlar
  function parseCfg(text) {
    const o = {}, t = String(text || '');
    let m; const re = /["']?(apiKey|authDomain|databaseURL|projectId|appId)["']?\s*:\s*["']([^"']+)["']/g;
    while ((m = re.exec(t))) o[m[1]] = m[2].trim();
    if (!o.apiKey || !o.projectId) return null;
    if (!o.databaseURL) o.databaseURL = 'https://' + o.projectId + '-default-rtdb.firebaseio.com';
    if (!o.authDomain) o.authDomain = o.projectId + '.firebaseapp.com';
    if (!/^https:\/\/[a-z0-9.-]+$/i.test(o.databaseURL.replace(/\/$/, ''))) return null;
    o.databaseURL = o.databaseURL.replace(/\/$/, '');
    return o;
  }
  const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
  // linkdə gedən qısa forma (Firebase veb açarları gizli deyil — onları bazanın qaydaları qoruyur)
  const encCfg = c => b64u(JSON.stringify({ k: c.apiKey, p: c.projectId, d: c.databaseURL, a: c.appId || '', u: c.authDomain || '' }));
  function decCfg(s) {
    try { const o = JSON.parse(unb64u(s)); return parseCfg(JSON.stringify({ apiKey: o.k, projectId: o.p, databaseURL: o.d, appId: o.a, authDomain: o.u })); }
    catch (e) { return null; }
  }
  function rid(n) {
    const a = new Uint8Array(n), abc = 'abcdefghijkmnpqrstuvwxyz23456789';
    crypto.getRandomValues(a); return Array.from(a, x => abc[x % abc.length]).join('');
  }

  async function connect(cfg) {
    const f = await sdk();
    const app = (f.apps || []).find(a => a.name === 'skaflive') || f.initializeApp({ apiKey: cfg.apiKey, authDomain: cfg.authDomain, databaseURL: cfg.databaseURL, projectId: cfg.projectId, appId: cfg.appId }, 'skaflive');
    const au = app.auth();
    if (!au.currentUser) await au.signInAnonymously();
    return { db: app.database(), uid: au.currentUser.uid };
  }
  function playEl() { const a = document.createElement('audio'); a.autoplay = true; a.setAttribute('playsinline', ''); a.style.display = 'none'; document.body.appendChild(a); return a; }
  const micGet = () => navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? navigator.mediaDevices.getUserMedia({ audio: AUDIO, video: false }) : Promise.reject(Object.assign(new Error('no media'), { name: 'NotSupportedError' }));
  // səs səviyyəsi (0..1): mikrofonun və ya gələn səsin həqiqətən getdiyini göstərmək üçün
  function makeMeter(actx, stream) {
    if (!actx || !stream) return () => 0;
    try { const src = actx.createMediaStreamSource(stream), an = actx.createAnalyser(); an.fftSize = 512; src.connect(an); const buf = new Float32Array(an.fftSize);
      return () => { an.getFloatTimeDomainData(buf); let q = 0; for (let i = 0; i < buf.length; i++) q += buf[i] * buf[i]; return Math.min(1, Math.sqrt(q / buf.length) * 5); }; }
    catch (e) { return () => 0; }
  }
  const micList = async () => { try { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput').map(d => ({ id: d.deviceId, name: d.label || 'Mikrofon' })); } catch (e) { return []; } };
  // ustaya kimin baxdığı görünsün: telefon / kompüter
  function devName() { const u = navigator.userAgent || ''; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android telefon' : 'Android planşet') : /Windows/.test(u) ? 'Windows kompüter' : /Mac/.test(u) ? 'Mac kompüter' : /Linux|CrOS/.test(u) ? 'Linux kompüter' : 'Cihaz'; }
  const jparse = v => { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch (e) { return null; } };

  /* ---------- Usta (yayımlayan) ---------- */
  async function host(cfg, h) {
    h = h || {};
    const { db, uid } = await connect(cfg);
    let mic = null, micErr = '';
    try { mic = await micGet(); } catch (e) { micErr = e.name || 'Error'; }
    let meter = makeMeter(h.actx, mic);
    const room = rid(12), R = db.ref('rooms/' + room);
    await R.child('host').set({ uid, t: Date.now(), name: String(h.name || '').slice(0, 60) });
    R.onDisconnect().remove();
    const peers = new Map();
    let muted = false, ended = false;
    const status = () => { if (ended) return; const st = [...peers.values()].map(p => p.st);
      h.onStatus && h.onStatus({ guests: peers.size, who: [...peers.values()].map(p => ({ d: p.d || 'Cihaz', st: p.st })), audio: !st.length ? 'none' : st.includes('connected') ? 'connected' : st.every(s => s === 'failed') ? 'failed' : 'connecting', mic: !!mic, micErr, muted }); };
    async function startPeer(sid, d) {
      const pc = new RTCPeerConnection({ iceServers: ICE }), P = { pc, el: null, st: 'connecting', pend: [], refs: [], d };
      (window.__livePcs = window.__livePcs || []).push(pc);
      peers.set(sid, P);
      if (mic) mic.getTracks().forEach(t => pc.addTrack(t, mic)); else pc.addTransceiver('audio', { direction: 'recvonly' });
      pc.ontrack = e => { if (!P.el) P.el = playEl(); P.el.srcObject = e.streams[0] || new MediaStream([e.track]); P.el.play().catch(() => h.onAutoplay && h.onAutoplay(() => P.el && P.el.play())); };
      pc.onicecandidate = e => { if (e.candidate && !ended) R.child('sh/' + sid + '/c').push().set(JSON.stringify(e.candidate)); };
      pc.onconnectionstatechange = () => { P.st = pc.connectionState === 'connected' ? 'connected' : pc.connectionState === 'failed' ? 'failed' : P.st; status(); };
      const aRef = R.child('sg/' + sid + '/a'), cRef = R.child('sg/' + sid + '/c');
      P.refs.push(aRef, cRef);
      aRef.on('value', async s => { const a = jparse(s.val()); if (!a || pc.currentRemoteDescription || pc.signalingState === 'closed') return;
        try { await pc.setRemoteDescription(a); P.pend.splice(0).forEach(c => pc.addIceCandidate(c).catch(() => {})); } catch (e) { P.st = 'failed'; status(); } });
      cRef.on('child_added', s => { const c = jparse(s.val()); if (!c) return; if (pc.currentRemoteDescription) pc.addIceCandidate(c).catch(() => {}); else P.pend.push(c); });
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      await R.child('sh/' + sid + '/o').set(JSON.stringify(pc.localDescription));
      status();
    }
    function stopPeer(sid) {
      const P = peers.get(sid); if (!P) return; peers.delete(sid);
      P.refs.forEach(r => r.off()); try { P.pc.close(); } catch (e) { /* bağlıdır */ }
      if (P.el) { P.el.srcObject = null; P.el.remove(); }
      if (!ended) { R.child('sh/' + sid).remove().catch(() => {}); R.child('sg/' + sid).remove().catch(() => {}); }
      status();
    }
    const gRef = R.child('g');
    gRef.on('value', s => { const v = s.val() || {};
      Object.keys(v).forEach(sid => { const P0 = peers.get(sid); if (P0) P0.d = String((v[sid] && v[sid].d) || '').slice(0, 30); });
      Object.keys(v).forEach(sid => { if (!peers.has(sid) && /^[a-z0-9]{8,20}$/.test(sid)) startPeer(sid, String((v[sid] && v[sid].d) || '').slice(0, 30)).catch(() => { const P = peers.get(sid); if (P) { P.st = 'failed'; status(); } }); });
      [...peers.keys()].forEach(sid => { if (!v[sid]) stopPeer(sid); }); status(); });
    status();
    let lastS = null;
    return {
      room, mic: !!mic, micErr,
      sendState(pStr, sStr) { if (ended) return Promise.resolve(); const o = { p: pStr, r: Date.now() }; if (sStr && sStr !== lastS) { o.s = sStr; lastS = sStr; } return R.child('st').update(o); },
      sendView(v) { if (ended) return Promise.resolve(); return R.child('vw').set(v); },
      setMute(b) { muted = !!b; if (mic) mic.getTracks().forEach(t => { t.enabled = !muted; }); status(); },
      micLevel() { return mic && !muted ? meter() : 0; },
      devices: micList,
      micId() { const t = mic && mic.getAudioTracks()[0]; return t && t.getSettings ? t.getSettings().deviceId || '' : ''; },
      // başqa mikrofona keçid: bütün qoşulmuş müştərilərdə səs yolu dəyişir, əlaqə qırılmır
      async setMic(id) { const ns = await navigator.mediaDevices.getUserMedia({ audio: Object.assign({ deviceId: { exact: id } }, AUDIO), video: false }), nt = ns.getAudioTracks()[0];
        nt.enabled = !muted;
        for (const P of peers.values()) { const snd = P.pc.getSenders().find(x => x.track && x.track.kind === 'audio'); if (snd) await snd.replaceTrack(nt); }
        if (mic) mic.getTracks().forEach(t => t.stop()); mic = ns; micErr = ''; meter = makeMeter(h.actx, mic); status(); },
      async end() { if (ended) return; gRef.off(); [...peers.keys()].forEach(stopPeer); ended = true;
        try { R.onDisconnect().cancel(); } catch (e) { /* yox */ }
        await R.remove().catch(() => {}); if (mic) mic.getTracks().forEach(t => t.stop()); },
    };
  }

  /* ---------- Müştəri (baxan) ---------- */
  async function guest(cfg, room, h) {
    h = h || {};
    const { db, uid } = await connect(cfg), R = db.ref('rooms/' + room);
    let seen = false, gone = false;
    const refs = [R.child('host'), R.child('st'), R.child('vw')];
    refs[0].on('value', s => { const v = s.val(); if (v) { seen = true; h.onHost && h.onHost(v); } else if (!gone) { gone = true; if (seen) h.onEnd && h.onEnd(); else h.onMissing && h.onMissing(); } });
    refs[1].on('value', s => { const v = s.val(); if (v && v.p) h.onState && h.onState(v.p, v.s || null); });
    refs[2].on('value', s => { const v = s.val(); if (v) h.onView && h.onView(v); });
    let pc = null, mic = null, me = null, muted = false, el = null, st = 'none', micErr = '', inMeter = () => 0;
    const status = () => h.onStatus && h.onStatus({ audio: st, mic: !!mic, micErr, muted });
    return {
      async join(withMic, actx) {
        if (pc || gone) return;
        // səs elementi düymə basılan anda yaradılır və «açılır» — telefonlar sonradan gələn səsi bloklamasın
        if (!el) { el = playEl(); el.muted = false; el.play().catch(() => {}); }
        const sid = rid(10);
        if (withMic) { try { mic = await micGet(); } catch (e) { micErr = e.name || 'Error'; } }
        pc = new RTCPeerConnection({ iceServers: ICE }); st = 'connecting'; status();
        (window.__livePcs = window.__livePcs || []).push(pc);
        const pend = [];
        pc.ontrack = e => { if (!el) el = playEl(); const st0 = e.streams[0] || new MediaStream([e.track]); el.srcObject = st0; inMeter = makeMeter(actx, st0); el.play().catch(() => h.onAutoplay && h.onAutoplay(() => el.play())); };
        pc.onicecandidate = e => { if (e.candidate) R.child('sg/' + sid + '/c').push().set(JSON.stringify(e.candidate)); };
        pc.onconnectionstatechange = () => { st = pc.connectionState === 'connected' ? 'connected' : pc.connectionState === 'failed' ? 'failed' : st; status(); };
        const oRef = R.child('sh/' + sid + '/o'), cRef = R.child('sh/' + sid + '/c'); refs.push(oRef, cRef);
        oRef.on('value', async s => { const o = jparse(s.val()); if (!o || pc.remoteDescription) return;
          try { await pc.setRemoteDescription(o);
            if (mic) mic.getTracks().forEach(t => pc.addTrack(t, mic));
            const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
            await R.child('sg/' + sid + '/a').set(JSON.stringify(pc.localDescription));
            pend.splice(0).forEach(c => pc.addIceCandidate(c).catch(() => {})); } catch (e) { st = 'failed'; status(); } });
        cRef.on('child_added', s => { const c = jparse(s.val()); if (!c) return; if (pc.remoteDescription) pc.addIceCandidate(c).catch(() => {}); else pend.push(c); });
        me = R.child('g/' + sid); await me.set({ uid, t: Date.now(), d: devName() }); me.onDisconnect().remove();
      },
      setMute(b) { muted = !!b; if (mic) mic.getTracks().forEach(t => { t.enabled = !muted; }); status(); },
      inLevel() { return inMeter(); },
      leave() { refs.forEach(r => r.off()); if (me) me.remove().catch(() => {}); if (pc) try { pc.close(); } catch (e) { /* yox */ } if (mic) mic.getTracks().forEach(t => t.stop()); },
    };
  }

  window.SkafLive = { parseCfg, encCfg, decCfg, host, guest, rid };
})();
