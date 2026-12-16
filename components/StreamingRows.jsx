/* @yb-template StreamingRows v3 fr – from the YeshBe component library. This copy is the app's own: change it freely. */
function StreamingRows({
  slugField = null,
  collection = "Video",
  items,
  publicData = !isLoggedIn,
  titleField = "title",
  imageField = "thumbnail",
  backdropField = "backdrop",
  videoField = "videoUrl",
  categoryField = "category",
  descriptionField = "description",
  yearField = "year",
  durationField = "duration",
  featuredField = "featured",
  categories,
  hero = true,
  continueWatching = true,
  watchPage,
  onPlay,
  rotate = 8,
  limit = 200,
  playerLabels,
  labels = {},
}) {
  const L = Object.assign({
    /* ★ fr – this copy's own words; labels={{ … }} still overrides any of them */
    play: "Lire",
    resume: "Reprendre",
    moreInfo: "Plus d'infos",
    continueWatching: "Reprendre la lecture",
    other: "À voir aussi",
    moreLike: "Similaires",
    close: "Fermer",
    watch: "Regarder",
    remove: "Retirer de la ligne",
    prev: "Précédent",
    next: "Suivant",
    slide: "Afficher {n}",
    empty: "Rien à regarder pour l'instant",
    emptySub: "Les vidéos que vous ajoutez apparaîtront ici.",
    error: "Impossible de charger les vidéos",
    left: "{n} restants",
  }, labels);

  const rtl = typeof dir !== "undefined" && dir === "rtl";
  const reduce = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasPlayer = typeof VideoPlayer !== "undefined";
  /* its own dialog, always – the kit's Modal is a small light card; a dark streaming site showed light text on it */
  const hasModal = false;
  const useStore = typeof useAppState === "function" ? useAppState : (k, d) => useState(d);
  const [progRaw, setProgress] = useStore("ybWatchProgress", {});
  const progress = progRaw && typeof progRaw === "object" ? progRaw : {};

  /* ---------- data ---------- */
  const [rows, setRows] = useState(Array.isArray(items) ? items : []);
  const [loading, setLoading] = useState(!Array.isArray(items));
  const [error, setError] = useState("");
  useEffect(() => {
    if (Array.isArray(items)) { setRows(items); setLoading(false); return; }
    if (!collection) return;
    let alive = true;
    setLoading(true); setError("");
    (async () => {
      try {
        const res = publicData ? await sdk.getPublicAll(collection, { limit }) : await sdk.getAll(collection, { limit });
        if (alive) setRows((res && res.data) || []);
      } catch (e) { if (alive) setError((e && e.message) || L.error); }
      finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, [collection, items, publicData]);

  const urlOf = (v) => {
    if (!v) return "";
    if (Array.isArray(v)) return urlOf(v[0]);
    if (typeof v === "object") return v.url || v.src || "";
    return String(v);
  };
  const truthy = (v) => v === true || v === 1 || /^(true|yes|1|on)$/i.test(String(v ?? ""));
  const loc = typeof appLocale === "function" ? appLocale() : undefined;
  const fmtDur = (v) => {
    if (v == null || v === "") return "";
    if (typeof v === "string" && !/^\d+(\.\d+)?$/.test(v.trim())) return v; /* "1h 42m", "S1 · 8 episodes" … as written */
    const mins = Math.round(Number(v));
    if (!isFinite(mins) || mins <= 0) return "";
    try {
      const h = Math.floor(mins / 60), m = mins % 60;
      const H = new Intl.NumberFormat(loc, { style: "unit", unit: "hour", unitDisplay: "narrow" });
      const M = new Intl.NumberFormat(loc, { style: "unit", unit: "minute", unitDisplay: "narrow" });
      return h ? H.format(h) + (m ? " " + M.format(m) : "") : M.format(m);
    } catch (e) { return String(mins); }
  };
  const fmtLeft = (sec) => {
    const mins = Math.max(1, Math.round(sec / 60));
    try { return L.left.replace("{n}", new Intl.NumberFormat(loc, { style: "unit", unit: "minute", unitDisplay: "narrow" }).format(mins)); }
    catch (e) { return L.left.replace("{n}", String(mins)); }
  };

  const videos = useMemo(() => rows.map((r, i) => ({
    id: r.id ?? i,
    rec: r,
    title: r[titleField] != null ? String(r[titleField]) : "",
    image: urlOf(r[imageField]) || urlOf(r[backdropField]),
    backdrop: urlOf(r[backdropField]) || urlOf(r[imageField]),
    video: urlOf(r.videoUrlVF) || urlOf(r.videoUrlVO) || urlOf(r[videoField]) || urlOf(r.videoUrl),
    category: r[categoryField] != null && r[categoryField] !== "" ? (Array.isArray(r[categoryField]) ? r[categoryField].map(String) : [String(r[categoryField])]) : [],
    description: r[descriptionField] != null ? String(r[descriptionField]) : "",
    year: yearField && r[yearField] != null && r[yearField] !== "" ? String(r[yearField]) : "",
    duration: durationField ? fmtDur(r[durationField]) : "",
    featured: featuredField ? truthy(r[featuredField]) : false,
  })), [rows, titleField, imageField, backdropField, videoField, categoryField, descriptionField, yearField, durationField, featuredField]);

  const progOf = (v) => {
    const p = progress[String(v.id)];
    if (!p || !(p.d > 0)) return null;
    return { t: p.t || 0, d: p.d, pct: Math.min(1, (p.t || 0) / p.d), at: p.at || 0 };
  };

  const featuredList = useMemo(() => {
    const f = videos.filter((v) => v.featured);
    if (f.length) return f.slice(0, 6);
    const withArt = videos.find((v) => v.backdrop);
    return withArt ? [withArt] : videos.slice(0, 1);
  }, [videos]);

  const groups = useMemo(() => {
    const order = Array.isArray(categories) && categories.length
      ? categories.map((c) => (typeof c === "string" ? { value: c, label: c } : c))
      : [];
    const seen = new Set(order.map((c) => String(c.value)));
    videos.forEach((v) => v.category.forEach((c) => { if (!seen.has(c)) { seen.add(c); order.push({ value: c, label: c }); } }));
    const out = order.map((c) => ({ key: "c:" + c.value, label: c.label, list: videos.filter((v) => v.category.includes(String(c.value))) })).filter((g) => g.list.length);
    const loose = videos.filter((v) => !v.category.length);
    if (loose.length) out.push({ key: "other", label: out.length ? L.other : "", list: loose });
    return out;
  }, [videos, categories]);

  const resumeList = useMemo(() => {
    if (!continueWatching) return [];
    return videos.map((v) => ({ v, p: progOf(v) }))
      .filter((x) => x.p && x.p.pct > 0.02 && x.p.pct < 0.95)
      .sort((a, b) => b.p.at - a.p.at).map((x) => x.v);
  }, [videos, progress, continueWatching]);

  /* ---------- hero rotation ---------- */
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  useEffect(() => { setHeroIdx(0); }, [featuredList.length]);
  useEffect(() => {
    if (reduce || !rotate || featuredList.length < 2 || heroPaused) return;
    const t = setInterval(() => { if (!document.hidden) setHeroIdx((i) => (i + 1) % featuredList.length); }, rotate * 1000);
    return () => clearInterval(t);
  }, [featuredList.length, heroPaused, rotate]);

  /* ---------- row scrolling ---------- */
  const scrollers = useRef({});
  const [edges, setEdges] = useState({});
  function measure(key) {
    const el = scrollers.current[key];
    if (!el) return;
    const x = Math.abs(el.scrollLeft);
    const next = { start: x > 4, end: x + el.clientWidth < el.scrollWidth - 4 };
    setEdges((e) => (e[key] && e[key].start === next.start && e[key].end === next.end ? e : Object.assign({}, e, { [key]: next })));
  }
  useEffect(() => {
    const all = () => Object.keys(scrollers.current).forEach(measure);
    all();
    window.addEventListener("resize", all);
    return () => window.removeEventListener("resize", all);
  }, [groups, resumeList]);
  function page(key, forward) {
    const el = scrollers.current[key];
    if (!el) return;
    const amount = el.clientWidth * 0.88 * (forward ? 1 : -1) * (rtl ? -1 : 1);
    el.scrollBy({ left: amount, behavior: reduce ? "auto" : "smooth" });
  }

  /* ---------- details / playback ---------- */
  const [open, setOpen] = useState(null);   /* video */
  const [playing, setPlaying] = useState(false);
  const [modalOn, setModalOn] = useState(false);
  function showDetails(v, play) {
    try { localStorage.setItem("current_film_id", String(v.id)); } catch (e) {}
    setOpen(v); setPlaying(!!play && !!v.video && hasPlayer); setModalOn(true);
  }
  function play(v) {
    try { localStorage.setItem("current_film_id", String(v.id)); } catch (e) {}
    if (typeof onPlay === "function") return onPlay(v.rec);
    if (watchPage) return navigateTo(watchPage, (() => { const sv = slugField ? v.rec[slugField] : v.rec.slug; return typeof sv === "string" && sv.trim() ? { id: v.id, slug: sv.trim() } : { id: v.id }; })());
    /* play in the details dialog with the same player as the film page */
    showDetails(v, true);
  }
  function closeDetails() { setModalOn(false); setPlaying(false); }
  function goToPage(v) {
    try { localStorage.setItem("current_film_id", String(v.id)); } catch (e) {}
    const sv = slugField ? v.rec[slugField] : v.rec.slug;
    const target = typeof sv === "string" && sv.trim() ? sv.trim() : String(v.id);
    closeDetails();
    navigateTo("/film/" + target);
  }
  function saveProgress(v, e) {
    if (!e || !(e.duration > 0)) return;
    setProgress((p) => Object.assign({}, p && typeof p === "object" ? p : {}, { [String(v.id)]: { t: Math.round(e.currentTime), d: Math.round(e.duration), at: Date.now() } }));
  }
  function forget(v) {
    setProgress((p) => { const n = Object.assign({}, p && typeof p === "object" ? p : {}); delete n[String(v.id)]; return n; });
  }

  /* fallback dialog: Esc + scroll lock */
  useEffect(() => {
    if (!modalOn || hasModal) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const k = (e) => { if (e.key === "Escape") closeDetails(); };
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", k); };
  }, [modalOn]);

  /* ---------- pieces ---------- */
  const Prev = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;
  const meta = (v, cls) => {
    const bits = [v.year, v.duration, v.category[0]].filter(Boolean);
    if (!bits.length) return null;
    return (
      <div className={"flex flex-wrap items-center gap-x-2 gap-y-1 " + cls}>
        {bits.map((b, i) => <React.Fragment key={i}>{i > 0 && <span className="opacity-50">•</span>}<span>{b}</span></React.Fragment>)}
      </div>
    );
  };

  function card(v, i, rowKey, withProgress) {
    const p = withProgress ? progOf(v) : null;
    return (
      <div key={rowKey + "-" + v.id + "-" + i} className="yb-sr-card relative w-[44vw] shrink-0 snap-start sm:w-[30vw] md:w-[calc((100%_-_3*0.75rem)/4)] lg:w-[calc((100%_-_4*0.75rem)/5)] xl:w-[calc((100%_-_5*0.75rem)/6)]">
        <button type="button" onClick={() => (withProgress ? play(v) : showDetails(v, false))} aria-label={v.title}
                className="group/card relative block aspect-video w-full overflow-hidden rounded-xl bg-surface-2 text-start shadow-sm ring-1 ring-border/50 transition duration-300 hover:z-10 hover:shadow-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/50">
          {v.image ? (
            <img src={v.image} alt="" loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-cover transition duration-500 ease-out group-hover/card:scale-[1.06]" />
          ) : (
            <span className="absolute inset-0 bg-gradient-to-br from-primary to-accent" />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <span className="absolute inset-0 flex items-center justify-center opacity-0 transition duration-300 group-hover/card:opacity-100 group-focus-visible/card:opacity-100">
            <span className="flex h-11 w-11 scale-90 items-center justify-center rounded-full bg-white/90 text-black shadow-lg transition duration-300 group-hover/card:scale-100">
              <Play size={18} className="ms-0.5 fill-current" />
            </span>
          </span>
          <span className={"absolute inset-x-0 bottom-0 px-2.5 sm:px-3 " + (p ? "pb-3" : "pb-2 sm:pb-2.5")}>
            <span className="line-clamp-1 text-[13px] font-semibold leading-tight text-white drop-shadow sm:text-sm">{v.title}</span>
            {p ? <span className="mt-0.5 block text-[11px] text-white/75">{fmtLeft(p.d - p.t)}</span> : meta(v, "mt-0.5 text-[11px] text-white/75")}
          </span>
          {p && (
            <span dir="ltr" className="absolute inset-x-2.5 bottom-1.5 h-1 overflow-hidden rounded-full bg-white/30">
              <span className="block h-full rounded-full bg-primary" style={{ width: p.pct * 100 + "%" }} />
            </span>
          )}
        </button>
        {withProgress && (
          <button type="button" onClick={() => forget(v)} aria-label={L.remove} title={L.remove}
                  className="absolute end-1.5 top-1.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75">
            <X size={14} />
          </button>
        )}
      </div>
    );
  }

  function row(key, label, list, withProgress) {
    const e = edges[key] || { start: false, end: true };
    return (
      <section key={key} className="group/row relative" aria-label={label || undefined}>
        {label && <h2 className="mb-1 text-base font-semibold tracking-tight text-text sm:text-lg">{label}</h2>}
        <div className="relative">
          <div ref={(el) => { scrollers.current[key] = el; }} onScroll={() => measure(key)}
               className="yb-sr-noscroll -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 py-3 md:mx-0 md:scroll-px-0 md:px-0">
            {list.map((v, i) => card(v, i, key, withProgress))}
          </div>
          {e.start && (
            <button type="button" onClick={() => page(key, false)} aria-label={L.prev}
                    className="absolute inset-y-3 start-0 z-20 hidden w-12 items-center justify-center rounded-e-xl text-white opacity-0 transition focus:opacity-100 group-hover/row:opacity-100 md:flex"
                    style={{ background: "linear-gradient(to " + (rtl ? "left" : "right") + ", rgba(0,0,0,.65), rgba(0,0,0,0))" }}>
              <Prev size={30} />
            </button>
          )}
          {e.end && (
            <button type="button" onClick={() => page(key, true)} aria-label={L.next}
                    className="absolute inset-y-3 end-0 z-20 hidden w-12 items-center justify-center rounded-s-xl text-white opacity-0 transition focus:opacity-100 group-hover/row:opacity-100 md:flex"
                    style={{ background: "linear-gradient(to " + (rtl ? "right" : "left") + ", rgba(0,0,0,.65), rgba(0,0,0,0))" }}>
              <Next size={30} />
            </button>
          )}
        </div>
      </section>
    );
  }

  function heroBlock() {
    const v = featuredList[Math.min(heroIdx, featuredList.length - 1)];
    if (!v) return null;
    const p = progOf(v);
    const resume = p && p.pct > 0.02 && p.pct < 0.95;
    return (
      <section className="relative isolate flex min-h-[440px] items-end overflow-hidden rounded-3xl bg-surface-2 sm:min-h-[480px] md:h-[68vh] md:max-h-[640px] md:min-h-[460px]"
               onMouseEnter={() => setHeroPaused(true)} onMouseLeave={() => setHeroPaused(false)}
               onFocus={() => setHeroPaused(true)} onBlur={() => setHeroPaused(false)}>
        {v.backdrop ? (
          <img key={v.id} src={v.backdrop} alt="" className="yb-sr-fade absolute inset-0 -z-10 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary to-accent" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/35 to-black/10" />
        <div className="absolute inset-0 -z-10" style={{ background: "linear-gradient(to " + (rtl ? "left" : "right") + ", rgba(0,0,0,.7), rgba(0,0,0,0) 65%)" }} />
        <div key={"t" + v.id} className="yb-sr-up w-full max-w-2xl p-5 pb-12 sm:p-8 sm:pb-14 md:p-12 md:pb-16">
          {v.category[0] && <div className="mb-3 inline-flex rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur">{v.category[0]}</div>}
          <h1 className="text-3xl font-black leading-[1.05] tracking-tight text-white drop-shadow-lg sm:text-5xl md:text-6xl" style={{ textWrap: "balance" }}>{v.title}</h1>
          {meta(v, "mt-3 text-sm font-medium text-white/80")}
          {v.description && <p className="mt-3 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">{v.description}</p>}
          {resume && (
            <div className="mt-4 flex max-w-xs items-center gap-3 text-xs text-white/80">
              <span dir="ltr" className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"><span className="block h-full bg-primary" style={{ width: p.pct * 100 + "%" }} /></span>
              <span>{fmtLeft(p.d - p.t)}</span>
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => play(v)} disabled={!v.video && !onPlay && !watchPage}
                    className="flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-semibold text-primary-text shadow-lg shadow-black/30 transition hover:bg-primary-hover active:scale-95 disabled:opacity-60">
              <Play size={20} className="fill-current" />{resume ? L.resume : L.play}
            </button>
            <button type="button" onClick={() => showDetails(v, false)}
                    className="flex h-12 items-center gap-2 rounded-xl bg-white/20 px-5 text-[15px] font-semibold text-white backdrop-blur-md transition hover:bg-white/30 active:scale-95">
              <Info size={20} />{L.moreInfo}
            </button>
          </div>
        </div>
        {featuredList.length > 1 && (
          <div className="absolute bottom-4 end-5 flex items-center gap-1.5 sm:end-8">
            {featuredList.map((f, i) => (
              <button key={f.id} type="button" onClick={() => setHeroIdx(i)} aria-label={L.slide.replace("{n}", f.title)} aria-current={i === heroIdx ? "true" : undefined}
                      className="flex h-6 items-center">
                <span className={"block h-1.5 rounded-full transition-all duration-300 " + (i === heroIdx ? "w-6 bg-white" : "w-1.5 bg-white/45 hover:bg-white/70")} />
              </button>
            ))}
          </div>
        )}
      </section>
    );
  }

  function details(v) {
    const p = progOf(v);
    const resume = p && p.pct > 0.02 && p.pct < 0.95;
    const similar = videos.filter((x) => x.id !== v.id && x.category.some((c) => v.category.includes(c))).slice(0, 6);
    const canPlayHere = hasPlayer && !!v.video;
    return (
      <div className="flex flex-col gap-5">
        <div className="relative overflow-hidden rounded-2xl bg-black">
          {playing && canPlayHere ? (
            <VideoPlayer key={v.id} src={v.video} poster={v.backdrop || v.image} title={v.title} autoPlay muted={false}
                         startAt={resume ? p.t : 0} onProgress={(e) => saveProgress(v, e)} labels={playerLabels} />
          ) : (
            <div className="relative aspect-video">
              {v.backdrop ? <img src={v.backdrop} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-gradient-to-br from-primary to-accent" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              {(canPlayHere || v.video) && (
                canPlayHere ? (
                  <button type="button" onClick={() => setPlaying(true)} aria-label={resume ? L.resume : L.play}
                          className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-text shadow-2xl transition hover:scale-110 active:scale-95">
                    <Play size={28} className="ms-1 fill-current" />
                  </button>
                ) : (
                  <a href={v.video} target="_blank" rel="noopener noreferrer"
                     className="absolute inset-x-0 bottom-4 mx-auto flex h-11 w-max items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-text shadow-xl transition hover:bg-primary-hover">
                    <ExternalLink size={16} />{L.watch}
                  </a>
                )
              )}
            </div>
          )}
        </div>
        <div>
          {!hasModal && <h2 className="text-xl font-bold tracking-tight text-text sm:text-2xl">{v.title}</h2>}
          {meta(v, "mt-1 text-sm text-text-secondary")}
          {v.category.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {v.category.map((c) => <span key={c} className="rounded-full bg-surface-2 px-2.5 py-1 text-xs text-text-secondary">{c}</span>)}
            </div>
          )}
          {v.description && <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-text">{v.description}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            {!playing && canPlayHere && (
              <button type="button" onClick={() => setPlaying(true)}
                      className="flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-text shadow-md transition hover:bg-primary-hover active:scale-95">
                <Play size={17} className="fill-current" />{resume ? L.resume : L.play}
              </button>
            )}
            <button type="button" onClick={() => goToPage(v)}
                    className="flex h-11 items-center gap-2 rounded-xl bg-surface-2 px-5 text-sm font-semibold text-text ring-1 ring-border transition hover:bg-surface-3 active:scale-95">
              <Info size={17} />{L.moreInfo}
            </button>
          </div>
        </div>
        {similar.length > 0 && (
          <div>
            <h3 className="mb-3 text-sm font-semibold text-text">{L.moreLike}</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {similar.map((s) => (
                <button key={s.id} type="button" onClick={() => { setOpen(s); setPlaying(false); }}
                        className="group/sim text-start focus:outline-none">
                  <span className="relative block aspect-video overflow-hidden rounded-lg bg-surface-2 ring-1 ring-border/50 group-focus-visible/sim:ring-4 group-focus-visible/sim:ring-primary/40">
                    {s.image ? <img src={s.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover/sim:scale-105" />
                             : <span className="absolute inset-0 bg-gradient-to-br from-primary to-accent" />}
                  </span>
                  <span className="mt-1.5 line-clamp-1 block text-xs font-medium text-text">{s.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const css = (
    <style>{`
      .yb-sr-noscroll{scrollbar-width:none;-webkit-overflow-scrolling:touch}.yb-sr-noscroll::-webkit-scrollbar{display:none}
      .yb-sr-card{transition:transform .3s cubic-bezier(.2,.7,.2,1)}
      @media (hover:hover){.yb-sr-card:hover{transform:scale(1.05);z-index:5}}
      @keyframes yb-sr-fade{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}
      .yb-sr-fade{animation:yb-sr-fade .9s ease-out both}
      @keyframes yb-sr-up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
      .yb-sr-up{animation:yb-sr-up .6s cubic-bezier(.2,.7,.2,1) both}
      @keyframes yb-sr-in{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}
      .yb-sr-in{animation:yb-sr-in .28s cubic-bezier(.2,.7,.2,1) both}
      @media (prefers-reduced-motion: reduce){.yb-sr-card{transition:none}.yb-sr-card:hover{transform:none}.yb-sr-fade,.yb-sr-up,.yb-sr-in{animation:none}}
    `}</style>
  );

  /* ---------- render ---------- */
  if (error) return <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-text-secondary">{error}</div>;

  if (loading) {
    return (
      <div className="flex flex-col gap-8">
        {hero && <Skeleton h={440} r={24} />}
        {[0, 1].map((r) => (
          <div key={r} className="flex flex-col gap-3">
            <Skeleton h={18} w={160} />
            <div className="flex gap-3 overflow-hidden">
              {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="aspect-video w-[44vw] shrink-0 animate-pulse rounded-xl bg-surface-2 sm:w-[30vw] md:w-[23%] lg:w-[18.5%]" />)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!videos.length) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-light text-primary"><Film size={28} /></div>
        <h3 className="text-lg font-semibold text-text">{L.empty}</h3>
        <p className="mt-1 max-w-xs text-sm text-text-secondary">{L.emptySub}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      {css}
      {hero && heroBlock()}
      <div className="flex flex-col gap-4 sm:gap-6">
        {resumeList.length > 0 && row("resume", L.continueWatching, resumeList, true)}
        {groups.map((g) => row(g.key, g.label, g.list, false))}
      </div>

      {open && (hasModal ? (
        <Modal open={modalOn} title={open.title} onClose={closeDetails}>
          {details(open)}
        </Modal>
      ) : modalOn && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={open.title}>
          <div onClick={closeDetails} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="yb-sr-in relative max-h-[92vh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-t-3xl border border-border bg-background p-4 text-text shadow-2xl sm:rounded-3xl sm:p-6"
               style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>
            <div className="sticky top-0 z-30 -mb-11 flex justify-end">
              <button type="button" onClick={closeDetails} aria-label={L.close} autoFocus
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80">
                <X size={18} />
              </button>
            </div>
            {details(open)}
          </div>
        </div>
      ))}
    </div>
  );
}
