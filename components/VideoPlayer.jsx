/* @yb-template VideoPlayer v1 fr – from the YeshBe component library. This copy is the app's own: change it freely. */
function VideoPlayer({
  src,
  poster,
  title,
  autoPlay = false,
  muted,
  loop = false,
  aspect = "16/9",
  rounded = true,
  chapters,
  startAt = 0,
  onProgress,
  onEnded,
  className = "",
  labels = {},
}) {
  const L = Object.assign({
    /* ★ fr – this copy's own words; labels={{ … }} still overrides any of them */
    play: "Lire",
    pause: "Pause",
    playVideo: "Lire la vidéo",
    mute: "Couper le son",
    unmute: "Réactiver le son",
    volume: "Volume",
    seek: "Position de lecture",
    speed: "Vitesse de lecture",
    normal: "Normale",
    pip: "Image dans l'image",
    fullscreen: "Plein écran",
    exitFullscreen: "Quitter le plein écran",
    back: "Reculer de 10 secondes",
    forward: "Avancer de 10 secondes",
    live: "EN DIRECT",
    error: "Impossible de lire cette vidéo dans ce navigateur.",
    open: "Ouvrir la vidéo",
    empty: "Aucune vidéo pour l'instant",
    loading: "Chargement…",
  }, labels);

  const rtl = typeof dir !== "undefined" && dir === "rtl";
  const reduce = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const startMuted = muted != null ? !!muted : !!autoPlay;
  const ratio = String(aspect || "16/9").replace(":", "/").replace(/\s+/g, " ");
  const uid = useRef("v" + Math.random().toString(36).slice(2)).current;

  /* ---------- what kind of source ---------- */
  const embed = useMemo(() => {
    const s = String(src || "").trim();
    let m = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/i);
    if (m) {
      const t = s.match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)s?/);
      const start = t ? (Number(t[1] || 0) * 3600 + Number(t[2] || 0) * 60 + Number(t[3] || 0)) : 0;
      return { type: "youtube", id: m[1], start };
    }
    m = s.match(/vimeo\.com\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/|album\/\d+\/video\/)?(\d+)(?:\/([\da-f]{6,}))?/i);
    if (m) {
      const h = s.match(/[?&]h=([\da-f]+)/i);
      return { type: "vimeo", id: m[1], hash: m[2] || (h && h[1]) || "" };
    }
    return null;
  }, [src]);

  /* ---------- lite embed (YouTube / Vimeo) ---------- */
  const [embedOn, setEmbedOn] = useState(!!autoPlay);
  const [clicked, setClicked] = useState(false);
  const [thumb, setThumb] = useState(0);
  useEffect(() => { setEmbedOn(!!autoPlay); setClicked(false); setThumb(0); }, [src]);

  /* ---------- native video state ---------- */
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const trackRef = useRef(null);
  const fillRef = useRef(null);
  const knobRef = useRef(null);
  const hideTimer = useRef(null);
  const tapRef = useRef({ t: 0, timer: null });
  const lastReport = useRef(0);
  const scrubRef = useRef(false);
  const pointerType = useRef("mouse");

  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(() => {
    try { const v = Number(localStorage.getItem("yb-vp-volume")); return v > 0 && v <= 1 ? v : 1; } catch (e) { return 1; }
  });
  const [isMuted, setIsMuted] = useState(startMuted);
  const [rate, setRate] = useState(1);
  const [ui, setUi] = useState(true);
  const [menu, setMenu] = useState(false);
  const [fs, setFs] = useState(false);
  const [pip, setPip] = useState(false);
  const [error, setError] = useState("");
  const [hover, setHover] = useState(null); /* { pct, t } */
  const [scrubbing, setScrubbing] = useState(false);
  const [flash, setFlash] = useState(null); /* { k, icon, side } */

  const live = duration === Infinity;
  const canPip = typeof document !== "undefined" && !!document.pictureInPictureEnabled;
  const marks = useMemo(() => (Array.isArray(chapters) ? chapters : [])
    .map((c) => ({ time: Number(c && c.time) || 0, label: String((c && (c.label ?? c.title)) ?? "") }))
    .sort((a, b) => a.time - b.time), [chapters]);
  const chapterAt = (t) => { let c = null; for (const m of marks) if (m.time <= t + 0.01) c = m; return c; };

  const fmtT = (s) => {
    if (!isFinite(s) || s < 0) s = 0;
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return h ? h + ":" + pad(m) + ":" + pad(sec) : m + ":" + pad(sec);
  };

  /* ---------- progress bar painted straight on the DOM (smooth, no re-render per frame) ---------- */
  function paint(t) {
    const v = videoRef.current;
    const d = v && isFinite(v.duration) ? v.duration : 0;
    const p = d ? Math.min(1, Math.max(0, (t == null ? v.currentTime : t) / d)) : 0;
    if (fillRef.current) fillRef.current.style.transform = "scaleX(" + p + ")";
    if (knobRef.current) knobRef.current.style.left = p * 100 + "%";
  }
  useEffect(() => {
    if (!playing) return;
    let raf;
    const loop = () => { if (!scrubRef.current) paint(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  function report(force) {
    const v = videoRef.current;
    if (!v || typeof onProgress !== "function" || !isFinite(v.duration)) return;
    const now = Date.now();
    if (!force && now - lastReport.current < 4000) return;
    lastReport.current = now;
    onProgress({ currentTime: v.currentTime, duration: v.duration });
  }

  /* ---------- the element's events ---------- */
  useEffect(() => {
    const v = videoRef.current;
    if (!v || embed) return;
    setError(""); setStarted(false); setPlaying(false); setCurrent(0); setDuration(0); setBuffered(0);
    if (/\.m3u8(\?|#|$)/i.test(String(src || "")) && !v.canPlayType("application/vnd.apple.mpegurl")) { setError(L.error); return; }
    v.volume = volume;
    v.muted = startMuted;
    const onPlay = () => {
      setPlaying(true); setStarted(true);
      try { window.dispatchEvent(new CustomEvent("yb-media-play", { detail: { source: uid } })); } catch (e) { /* ignore */ }
    };
    const onPause = () => { setPlaying(false); setUi(true); paint(); report(true); };
    const onTime = () => { if (!scrubRef.current) { setCurrent(v.currentTime); paint(); } report(false); };
    const onMeta = () => {
      setDuration(v.duration);
      if (startAt > 0 && isFinite(v.duration) && startAt < v.duration - 2) { v.currentTime = startAt; setCurrent(startAt); }
      paint();
    };
    const onProg = () => {
      try {
        const b = v.buffered; let end = 0;
        for (let i = 0; i < b.length; i++) if (b.start(i) <= v.currentTime + 0.5) end = Math.max(end, b.end(i));
        setBuffered(isFinite(v.duration) && v.duration ? end / v.duration : 0);
      } catch (e) { /* ignore */ }
    };
    const onWait = () => setWaiting(true);
    const onCan = () => setWaiting(false);
    const onEnd = () => { setPlaying(false); setUi(true); report(true); if (typeof onEnded === "function") onEnded(); };
    const onErr = () => { setError(L.error); setWaiting(false); };
    const onVol = () => { setIsMuted(v.muted); if (!v.muted) setVolume(v.volume); };
    const onRate = () => setRate(v.playbackRate);
    const onPipIn = () => setPip(true);
    const onPipOut = () => setPip(false);
    const ev = { play: onPlay, playing: onCan, pause: onPause, timeupdate: onTime, loadedmetadata: onMeta, durationchange: onMeta,
      progress: onProg, waiting: onWait, canplay: onCan, seeked: onCan, ended: onEnd, error: onErr, volumechange: onVol,
      ratechange: onRate, enterpictureinpicture: onPipIn, leavepictureinpicture: onPipOut };
    Object.keys(ev).forEach((k) => v.addEventListener(k, ev[k]));
    if (v.readyState >= 1) onMeta();
    if (autoPlay) {
      const p = v.play();
      if (p && p.catch) p.catch(() => { v.muted = true; const p2 = v.play(); if (p2 && p2.catch) p2.catch(() => {}); });
    }
    return () => { Object.keys(ev).forEach((k) => v.removeEventListener(k, ev[k])); report(true); };
  }, [src, embed]);

  /* another player (or the music player) started – this one pauses */
  useEffect(() => {
    const h = (e) => {
      const v = videoRef.current;
      if (e && e.detail && e.detail.source !== uid && v && !v.paused) v.pause();
    };
    window.addEventListener("yb-media-play", h);
    return () => window.removeEventListener("yb-media-play", h);
  }, []);

  /* full screen */
  useEffect(() => {
    const h = () => setFs(!!(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener("fullscreenchange", h);
    document.addEventListener("webkitfullscreenchange", h);
    return () => { document.removeEventListener("fullscreenchange", h); document.removeEventListener("webkitfullscreenchange", h); };
  }, []);

  /* auto-hiding controls */
  function poke() {
    setUi(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      const v = videoRef.current;
      if (v && !v.paused && !scrubRef.current) { setUi(false); setMenu(false); }
    }, 2600);
  }
  useEffect(() => { if (playing) poke(); else { clearTimeout(hideTimer.current); setUi(true); } }, [playing]);
  useEffect(() => () => { clearTimeout(hideTimer.current); clearTimeout(tapRef.current.timer); }, []);

  /* close the speed menu on an outside click */
  useEffect(() => {
    if (!menu) return;
    const h = (e) => { if (!e.target.closest || !e.target.closest("[data-yb-vp-menu]")) setMenu(false); };
    document.addEventListener("pointerdown", h);
    return () => document.removeEventListener("pointerdown", h);
  }, [menu]);

  /* ---------- actions ---------- */
  function toggle() {
    const v = videoRef.current;
    if (!v || error) return;
    if (v.paused || v.ended) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
  }
  function seekTo(t) {
    const v = videoRef.current;
    if (!v || !isFinite(v.duration)) return;
    v.currentTime = Math.max(0, Math.min(v.duration, t));
    setCurrent(v.currentTime); paint(v.currentTime);
  }
  function skip(n) { const v = videoRef.current; if (v) seekTo(v.currentTime + n); }
  function setVol(n) {
    const v = videoRef.current; if (!v) return;
    n = Math.max(0, Math.min(1, n));
    v.volume = n; v.muted = n === 0;
    setVolume(n); setIsMuted(n === 0);
    try { if (n > 0) localStorage.setItem("yb-vp-volume", String(n)); } catch (e) { /* ignore */ }
  }
  function toggleMute() {
    const v = videoRef.current; if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) { v.volume = 0.6; setVolume(0.6); }
    setIsMuted(v.muted);
  }
  function setSpeed(r) { const v = videoRef.current; if (v) v.playbackRate = r; setRate(r); setMenu(false); }
  async function togglePip() {
    const v = videoRef.current; if (!v) return;
    try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else await v.requestPictureInPicture(); } catch (e) { /* ignore */ }
  }
  function toggleFs() {
    const w = wrapRef.current, v = videoRef.current;
    const inFs = document.fullscreenElement || document.webkitFullscreenElement;
    try {
      if (inFs) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (w && w.requestFullscreen) w.requestFullscreen();
      else if (w && w.webkitRequestFullscreen) w.webkitRequestFullscreen();
      else if (v && v.webkitEnterFullscreen) v.webkitEnterFullscreen(); /* iPhone */
    } catch (e) { /* ignore */ }
  }
  function showFlash(icon, side) {
    if (reduce) return;
    const k = Date.now();
    setFlash({ k, icon, side });
    setTimeout(() => setFlash((f) => (f && f.k === k ? null : f)), 550);
  }

  function onKey(e) {
    const t = e.target;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onButton = t && t !== wrapRef.current && /^(BUTTON|A|INPUT|SELECT)$/.test(t.tagName);
    const k = e.key;
    const v = videoRef.current;
    if (!v) return;
    let done = true;
    if ((k === " " || k === "Enter") && !onButton) toggle();
    else if (k === "k" || k === "K") toggle();
    else if (k === "ArrowRight" && t.getAttribute("role") !== "slider") skip(5);
    else if (k === "ArrowLeft" && t.getAttribute("role") !== "slider") skip(-5);
    else if (k === "l" || k === "L") skip(10);
    else if (k === "j" || k === "J") skip(-10);
    else if (k === "ArrowUp") setVol((v.muted ? 0 : v.volume) + 0.1);
    else if (k === "ArrowDown") setVol((v.muted ? 0 : v.volume) - 0.1);
    else if (k === "m" || k === "M") toggleMute();
    else if (k === "f" || k === "F") toggleFs();
    else if ((k === "i" || k === "I") && canPip) togglePip();
    else if (k === "Home") seekTo(0);
    else if (k === "End") seekTo(v.duration);
    else if (/^[0-9]$/.test(k) && isFinite(v.duration)) seekTo((Number(k) / 10) * v.duration);
    else if (k === ">" ) setSpeed(Math.min(2, rate + 0.25));
    else if (k === "<") setSpeed(Math.max(0.25, rate - 0.25));
    else if (k === "Escape" && menu) setMenu(false);
    else done = false;
    if (done) { e.preventDefault(); poke(); }
  }

  /* taps / clicks on the picture: mouse = play/pause, double click = full screen;
     touch = show/hide the controls, double tap on a side = ±10 s */
  function onSurfaceUp(e) {
    if (error) return;
    if (e.pointerType === "mouse") return; /* handled by onClick */
    const now = Date.now();
    const r = e.currentTarget.getBoundingClientRect();
    const left = e.clientX - r.left < r.width / 2;
    if (now - tapRef.current.t < 280) {
      clearTimeout(tapRef.current.timer);
      tapRef.current.t = 0;
      if (!started) { toggle(); return; }
      skip(left ? -10 : 10);
      showFlash(left ? "back" : "fwd", left ? "left" : "right");
      return;
    }
    tapRef.current.t = now;
    tapRef.current.timer = setTimeout(() => {
      if (!started) { toggle(); return; }
      if (ui && playing) { setUi(false); setMenu(false); } else poke();
    }, 240);
  }

  /* ---------- seek bar ---------- */
  function pctFrom(e) {
    const r = trackRef.current.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  }
  function onTrackDown(e) {
    const v = videoRef.current;
    if (!v || !isFinite(v.duration)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
    scrubRef.current = true; setScrubbing(true);
    const p = pctFrom(e);
    paint(p * v.duration); setCurrent(p * v.duration); setHover({ pct: p, t: p * v.duration });
  }
  function onTrackMove(e) {
    const v = videoRef.current;
    if (!v || !isFinite(v.duration) || !trackRef.current) return;
    const p = pctFrom(e);
    setHover({ pct: p, t: p * v.duration });
    if (scrubRef.current) { paint(p * v.duration); setCurrent(p * v.duration); }
    poke();
  }
  function onTrackUp(e) {
    if (!scrubRef.current) return;
    scrubRef.current = false; setScrubbing(false);
    const v = videoRef.current;
    if (v && isFinite(v.duration)) seekTo(pctFrom(e) * v.duration);
    if (e.pointerType !== "mouse") setHover(null);
  }
  function onTrackKey(e) {
    const v = videoRef.current; if (!v || !isFinite(v.duration)) return;
    const k = e.key;
    if (k === "ArrowRight" || k === "ArrowUp") { e.preventDefault(); e.stopPropagation(); skip(5); }
    else if (k === "ArrowLeft" || k === "ArrowDown") { e.preventDefault(); e.stopPropagation(); skip(-5); }
    else if (k === "PageUp") { e.preventDefault(); e.stopPropagation(); skip(30); }
    else if (k === "PageDown") { e.preventDefault(); e.stopPropagation(); skip(-30); }
  }

  /* ---------- render ---------- */
  const shape = rounded ? "rounded-2xl" : "";
  const css = (
    <style>{`
      .yb-vp-fade{transition:opacity .25s ease, transform .25s ease}
      .yb-vp-knob{transition:transform .15s ease}
      .yb-vp-btn{transition:background-color .15s ease, transform .15s ease}
      .yb-vp-btn:active{transform:scale(.92)}
      @keyframes yb-vp-flash{0%{opacity:0;transform:scale(.7)}25%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.15)}}
      .yb-vp-flash{animation:yb-vp-flash .55s ease-out both}
      @keyframes yb-vp-pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.35)}50%{box-shadow:0 0 0 14px rgba(255,255,255,0)}}
      .yb-vp-big{animation:yb-vp-pulse 2.4s ease-in-out infinite}
      .yb-vp-wrap:fullscreen{border-radius:0;width:100%;height:100%;aspect-ratio:auto!important}
      .yb-vp-wrap:-webkit-full-screen{border-radius:0;width:100%;height:100%}
      .yb-vp-range{-webkit-appearance:none;appearance:none;background:transparent;height:20px;cursor:pointer}
      .yb-vp-range::-webkit-slider-runnable-track{height:4px;border-radius:9999px;background:linear-gradient(to right,#fff var(--yb-vp-v),rgba(255,255,255,.3) var(--yb-vp-v))}
      .yb-vp-range::-moz-range-track{height:4px;border-radius:9999px;background:rgba(255,255,255,.3)}
      .yb-vp-range::-moz-range-progress{height:4px;border-radius:9999px;background:#fff}
      .yb-vp-range::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;margin-top:-4px;border-radius:9999px;background:#fff;border:0}
      .yb-vp-range::-moz-range-thumb{width:12px;height:12px;border-radius:9999px;background:#fff;border:0}
      @media (prefers-reduced-motion: reduce){.yb-vp-fade,.yb-vp-knob,.yb-vp-btn{transition:none}.yb-vp-big,.yb-vp-flash{animation:none}}
    `}</style>
  );

  if (!src) {
    return (
      <div className={"flex w-full flex-col items-center justify-center gap-2 border border-dashed border-border bg-surface-2 text-text-muted " + shape + " " + className}
           style={{ aspectRatio: ratio }}>
        <Play size={28} strokeWidth={1.5} />
        <span className="text-sm">{L.empty}</span>
      </div>
    );
  }

  /* ---- YouTube / Vimeo: a thumbnail and a play button; the iframe only after the click ---- */
  if (embed) {
    const yt = embed.type === "youtube";
    const thumbs = yt
      ? [poster, "https://i.ytimg.com/vi/" + embed.id + "/maxresdefault.jpg", "https://i.ytimg.com/vi/" + embed.id + "/hqdefault.jpg"].filter(Boolean)
      : [poster, "https://vumbnail.com/" + embed.id + ".jpg"].filter(Boolean);
    const img = thumbs[thumb];
    const quiet = !clicked && startMuted; /* only an autoplay that nobody clicked starts muted */
    const frameSrc = yt
      ? "https://www.youtube-nocookie.com/embed/" + embed.id + "?autoplay=1&rel=0&playsinline=1&modestbranding=1" +
        (embed.start ? "&start=" + embed.start : startAt > 0 ? "&start=" + Math.floor(startAt) : "") +
        (loop ? "&loop=1&playlist=" + embed.id : "") + (quiet ? "&mute=1" : "") +
        (typeof activeLang !== "undefined" && activeLang ? "&hl=" + encodeURIComponent(activeLang) : "")
      : "https://player.vimeo.com/video/" + embed.id + "?autoplay=1&dnt=1&title=0&byline=0&portrait=0" +
        (embed.hash ? "&h=" + embed.hash : "") + (loop ? "&loop=1" : "") + (quiet ? "&muted=1" : "");
    const start = () => {
      setEmbedOn(true); setClicked(true);
      try { window.dispatchEvent(new CustomEvent("yb-media-play", { detail: { source: uid } })); } catch (e) { /* ignore */ }
    };
    return (
      <div className={"group relative w-full overflow-hidden bg-black " + shape + " " + className} style={{ aspectRatio: ratio }}>
        {css}
        {embedOn ? (
          <iframe src={frameSrc} title={title || L.playVideo} className="absolute inset-0 h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                  allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <button type="button" onClick={start} aria-label={(title ? title + " – " : "") + L.playVideo}
                  className="absolute inset-0 block h-full w-full cursor-pointer text-start focus:outline-none">
            {img ? (
              <img src={img} alt="" loading="lazy" draggable={false}
                   onLoad={(e) => { if (yt && !poster && thumb === 0 && e.currentTarget.naturalWidth > 0 && e.currentTarget.naturalWidth < 200) setThumb(1); }}
                   onError={() => setThumb((i) => (i + 1 < thumbs.length ? i + 1 : thumbs.length))}
                   className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.03]" />
            ) : (
              <span className="absolute inset-0 bg-gradient-to-br from-primary to-accent opacity-80" />
            )}
            <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/40" />
            {title && <span className="absolute inset-x-0 top-0 line-clamp-2 p-4 text-sm font-semibold text-white drop-shadow sm:p-5 sm:text-lg">{title}</span>}
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="yb-vp-big flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-text shadow-2xl transition duration-300 group-hover:scale-110 group-focus-visible:ring-4 group-focus-visible:ring-white/60 sm:h-20 sm:w-20">
                <Play size={30} className="ms-1 fill-current" />
              </span>
            </span>
            <span className="absolute bottom-3 end-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur">
              {yt ? "YouTube" : "Vimeo"}
            </span>
          </button>
        )}
      </div>
    );
  }

  /* ---- a file: our own controls ---- */
  const pct = duration && isFinite(duration) ? current / duration : 0;
  const chap = chapterAt(current);
  const hoverChap = hover ? chapterAt(hover.t) : null;
  const showUi = ui || !playing || !!error;
  const VolIcon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const btn = "yb-vp-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70";
  const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];
  const nf = (n) => { try { return new Intl.NumberFormat(typeof appLocale === "function" ? appLocale() : undefined).format(n); } catch (e) { return String(n); } };

  return (
    <div ref={wrapRef} tabIndex={0} onKeyDown={onKey} onPointerMove={(e) => { if (e.pointerType === "mouse") poke(); }}
         onPointerLeave={(e) => { if (e.pointerType === "mouse" && playing && !scrubbing) { setUi(false); setHover(null); } }}
         aria-label={title || L.playVideo} role="region"
         className={"yb-vp-wrap group/vp relative w-full select-none overflow-hidden bg-black outline-none focus-visible:ring-4 focus-visible:ring-primary/40 " + shape + " " + className}
         style={{ aspectRatio: ratio, cursor: showUi ? "default" : "none" }}>
      {css}
      <video ref={videoRef} src={src} poster={poster} playsInline preload={autoPlay ? "auto" : "metadata"} loop={loop}
             muted={startMuted} className="absolute inset-0 h-full w-full bg-black object-contain" />

      {/* the picture is the play / pause surface */}
      <div className="absolute inset-0" onPointerDown={(e) => { pointerType.current = e.pointerType || "mouse"; }}
           onClick={(e) => { if (pointerType.current === "mouse" && e.detail <= 1 && !error) { toggle(); poke(); } }}
           onDoubleClick={() => { if (pointerType.current === "mouse") toggleFs(); }} onPointerUp={onSurfaceUp} />

      {/* poster shade + big play */}
      {!started && !error && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-black/30" />
          <button type="button" onClick={toggle} aria-label={L.play}
                  className="yb-vp-big absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-text shadow-2xl transition hover:scale-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60 sm:h-20 sm:w-20">
            <Play size={30} className="ms-1 fill-current" />
          </button>
        </>
      )}

      {/* buffering */}
      {waiting && playing && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader2 size={44} className="animate-spin text-white/90" aria-label={L.loading} />
        </div>
      )}

      {/* double-tap feedback */}
      {flash && (
        <div key={flash.k} className={"yb-vp-flash pointer-events-none absolute top-1/2 flex h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white " + (flash.side === "left" ? "left-[18%]" : "right-[18%]")}>
          {flash.icon === "back" ? <RotateCcw size={26} /> : <RotateCw size={26} />}
        </div>
      )}

      {/* error */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 p-6 text-center text-white">
          <AlertCircle size={30} className="text-white/80" />
          <p className="max-w-xs text-sm text-white/85">{error}</p>
          <a href={src} target="_blank" rel="noopener noreferrer"
             className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/15 px-4 text-sm font-medium text-white backdrop-blur transition hover:bg-white/25">
            <ExternalLink size={15} />{L.open}
          </a>
        </div>
      )}

      {/* top: title */}
      {title && started && (
        <div className={"yb-vp-fade pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-4 pb-10 pt-3 sm:px-5 sm:pt-4 " + (showUi ? "opacity-100" : "-translate-y-2 opacity-0")}>
          <div className="truncate text-sm font-semibold text-white sm:text-base">{title}</div>
        </div>
      )}
      {title && !started && !error && (
        <div className="pointer-events-none absolute inset-x-0 top-0 p-4 sm:p-5">
          <div className="line-clamp-2 text-sm font-semibold text-white drop-shadow sm:text-lg">{title}</div>
        </div>
      )}

      {/* bottom controls */}
      {!error && started && (
        <div className={"yb-vp-fade absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2 pb-1.5 pt-12 sm:px-3 sm:pb-2 " + (showUi ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0")}>
          {/* seek bar – a media timeline always runs left → right */}
          {!live && (
            <div dir="ltr" className="relative mx-1 mb-0.5">
              <div ref={trackRef} role="slider" tabIndex={0} aria-label={L.seek} aria-valuemin={0} aria-valuemax={Math.floor(duration || 0)}
                   aria-valuenow={Math.floor(current)} aria-valuetext={fmtT(current) + " / " + fmtT(duration)}
                   onPointerDown={onTrackDown} onPointerMove={onTrackMove} onPointerUp={onTrackUp} onPointerCancel={onTrackUp}
                   onPointerLeave={() => { if (!scrubRef.current) setHover(null); }} onKeyDown={onTrackKey}
                   className="group/seek relative flex h-5 cursor-pointer touch-none items-center focus:outline-none">
                <div className={"relative h-1 w-full overflow-hidden rounded-full bg-white/25 transition-[height] duration-150 group-hover/seek:h-1.5 " + (scrubbing ? "h-1.5" : "")}>
                  <div className="absolute inset-y-0 left-0 rounded-full bg-white/40" style={{ width: Math.max(pct, buffered) * 100 + "%" }} />
                  {hover && !scrubbing && <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: hover.pct * 100 + "%" }} />}
                  <div ref={fillRef} className="absolute inset-0 origin-left bg-primary" style={{ transform: "scaleX(" + pct + ")" }} />
                  {duration > 0 && marks.filter((m) => m.time > 0 && m.time < duration).map((m, i) => (
                    <span key={i} className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-black/70" style={{ left: (m.time / duration) * 100 + "%" }} />
                  ))}
                </div>
                <span ref={knobRef}
                      className={"yb-vp-knob pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow ring-2 ring-white/90 " +
                                 (scrubbing ? "scale-125" : "scale-0 group-hover/seek:scale-100 group-focus-visible/seek:scale-100")}
                      style={{ left: pct * 100 + "%" }} />
                {hover && (
                  <div className="pointer-events-none absolute bottom-6 flex -translate-x-1/2 flex-col items-center gap-0.5 whitespace-nowrap rounded-lg bg-black/85 px-2 py-1 text-center text-xs font-medium tabular-nums text-white shadow-lg"
                       style={{ left: "clamp(28px, " + hover.pct * 100 + "%, calc(100% - 28px))" }}>
                    {hoverChap && hoverChap.label && <span className="max-w-[180px] truncate font-normal text-white/80">{hoverChap.label}</span>}
                    <span>{fmtT(hover.t)}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center gap-0.5 sm:gap-1">
            <button type="button" onClick={toggle} aria-label={playing ? L.pause : L.play} className={btn}>
              {playing ? <Pause size={20} className="fill-current" /> : <Play size={20} className="ms-0.5 fill-current" />}
            </button>
            {!live && (
              <>
                <button type="button" onClick={() => skip(-10)} aria-label={L.back} className={btn + " hidden sm:flex"}><RotateCcw size={18} /></button>
                <button type="button" onClick={() => skip(10)} aria-label={L.forward} className={btn + " hidden sm:flex"}><RotateCw size={18} /></button>
              </>
            )}
            <div className="group/vol flex items-center">
              <button type="button" onClick={toggleMute} aria-label={isMuted ? L.unmute : L.mute} className={btn}><VolIcon size={20} /></button>
              <div className="hidden w-0 overflow-hidden transition-[width] duration-200 group-hover/vol:w-20 group-focus-within/vol:w-20 md:block" dir="ltr">
                <input type="range" min={0} max={1} step={0.02} value={isMuted ? 0 : volume} aria-label={L.volume}
                       onChange={(e) => setVol(Number(e.target.value))}
                       className="yb-vp-range ms-1 w-[72px]" style={{ "--yb-vp-v": (isMuted ? 0 : volume) * 100 + "%" }} />
              </div>
            </div>
            <div dir="ltr" className="ms-1 shrink-0 text-xs font-medium tabular-nums text-white/90 sm:text-[13px]">
              {live ? (
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-error" />{L.live}</span>
              ) : (
                <>{fmtT(current)}<span className="text-white/50"> / {fmtT(duration)}</span></>
              )}
            </div>
            {chap && chap.label && (
              <span className="ms-2 hidden min-w-0 truncate text-[13px] text-white/75 md:inline">
                <span className="me-2 text-white/40">•</span>{chap.label}
              </span>
            )}
            <div className="ms-auto flex items-center gap-0.5 sm:gap-1">
              <div className="relative" data-yb-vp-menu="">
                <button type="button" onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu} aria-label={L.speed}
                        className={btn + " w-auto min-w-[40px] px-2 text-xs font-semibold tabular-nums"}>
                  {rate === 1 ? <Gauge size={19} /> : nf(rate) + "×"}
                </button>
                {menu && (
                  <div role="menu" aria-label={L.speed}
                       className="absolute bottom-12 end-0 z-10 w-36 overflow-hidden rounded-xl border border-white/10 bg-black/85 p-1 shadow-2xl backdrop-blur-md">
                    <div className="px-3 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wide text-white/50">{L.speed}</div>
                    {rates.map((r) => (
                      <button key={r} type="button" role="menuitemradio" aria-checked={rate === r} onClick={() => setSpeed(r)}
                              className={"flex h-9 w-full items-center justify-between rounded-lg px-3 text-start text-sm transition " + (rate === r ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10")}>
                        <span className="tabular-nums">{r === 1 ? L.normal : nf(r) + "×"}</span>
                        {rate === r && <Check size={15} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {canPip && (
                <button type="button" onClick={togglePip} aria-label={L.pip} aria-pressed={pip} className={btn + " hidden sm:flex"}>
                  <PictureInPicture2 size={19} />
                </button>
              )}
              <button type="button" onClick={toggleFs} aria-label={fs ? L.exitFullscreen : L.fullscreen} className={btn}>
                {fs ? <Minimize size={19} /> : <Maximize size={19} />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
