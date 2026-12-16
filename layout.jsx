function AppShell({ children, isLoggedIn, user, navigateTo, onLogout, currentPage,
                    activeLang, langs, switchLang, dir, schema }) {
  const t = {
    root       : "min-h-screen bg-background text-text flex flex-col",
    header     : "fixed inset-x-0 top-0 z-50 h-16 md:h-20 transition-all duration-300",
    headerSolid: "bg-black/75 backdrop-blur-xl border-b border-white/10",
    headerClear: "bg-gradient-to-b from-black/70 to-transparent border-b border-transparent",
    bar        : "mx-auto flex h-full max-w-[1600px] items-center gap-4 px-4 sm:px-8",
    brandBtn   : "flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
    brand      : "text-4xl leading-none tracking-[0.08em] text-white",
    links      : "ms-10 hidden items-center gap-8 md:flex",
    link       : "relative py-2 text-sm font-medium uppercase tracking-[0.14em] text-white/85 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded",
    linkOn     : "relative py-2 text-sm font-medium uppercase tracking-[0.14em] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded",
    underline  : "absolute inset-x-0 -bottom-0.5 h-px bg-accent shadow-[0_0_8px_var(--accent)]",
    proBtn     : "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/25 px-3.5 text-xs font-semibold uppercase tracking-[0.1em] text-white/90 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-4",
    iconBtn    : "flex h-11 w-11 items-center justify-center rounded-full text-white/90 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
    searchForm : "flex items-center overflow-hidden rounded-full transition-all duration-300",
    searchOpen : "w-64 bg-white/10 border border-white/20",
    searchShut : "w-11 border border-transparent",
    searchInput: "w-full bg-transparent pe-4 text-sm text-white placeholder:text-white/50 focus:outline-none",
    lang       : "rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-widest transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
    langOn     : "bg-primary text-primary-text",
    langOff    : "text-white/80 hover:text-white",
    tabbar     : "fixed inset-x-0 bottom-0 z-[100000] flex border-t border-white/10 bg-black/80 backdrop-blur-xl md:hidden",
    tab        : "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 pt-2 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
    tabOn      : "text-accent",
    tabOff     : "text-text-secondary hover:text-text",
    dot        : "absolute top-0 h-1 w-8 rounded-b-full bg-accent shadow-[0_0_12px_3px_var(--accent)]",
    overlay    : "fixed inset-0 z-[60] flex flex-col bg-black/90 px-5 pt-6 backdrop-blur-2xl md:hidden",
    ovInput    : "w-full bg-transparent text-4xl tracking-wider text-white placeholder:text-white/30 focus:outline-none",
    main       : "flex-1",
    footer     : "bg-surface-2 border-t border-border pb-28 pt-14 md:pb-10 md:pt-20",
    fWrap      : "mx-auto max-w-[1600px] px-4 sm:px-8",
    fGrid      : "grid gap-12 md:grid-cols-12",
    fBrand     : "text-6xl leading-none tracking-[0.08em] text-text",
    fLine      : "mt-4 max-w-sm text-base leading-relaxed text-text-secondary",
    fHead      : "text-xs font-semibold uppercase tracking-[0.2em] text-accent",
    fLink      : "text-lg text-text-secondary transition hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded",
    fBottom    : "mt-14 flex flex-col gap-2 border-t border-border pt-6 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between"
  };

  const items = (navigation(schema.pages, activeLang) || []).filter(i => i.route.indexOf(":") === -1 && (!i.auth || isLoggedIn));
  const homeItem = items.find(i => i.home) || items[0];
  const homeName = homeItem ? homeItem.name : "Home";
  const isHome = currentPage === homeName;

  const scrolledS = useState(false);
  const scrolled = scrolledS[0]; const setScrolled = scrolledS[1];
  const deskS = useState(false);
  const deskSearch = deskS[0]; const setDeskSearch = deskS[1];
  const mobS = useState(false);
  const mobSearch = mobS[0]; const setMobSearch = mobS[1];
  const qS = useState("");
  const q = qS[0]; const setQ = qS[1];
  const deskRef = useRef(null);
  const mobRef = useRef(null);

  useEffect(() => {
    const killBadge = () => {
      try {
        const nodes = document.querySelectorAll("body *");
        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          if (el.closest("#root, [data-yb-app]")) continue;
          const txt = (el.textContent || "").toLowerCase();
          if (txt.indexOf("built with") !== -1 && txt.indexOf("yeshbe") !== -1 && txt.length < 80) {
            const target = el.closest("a, div") || el;
            target.style.display = "none";
          }
        }
        document.querySelectorAll("a[href*='yeshbe'], [class*='yeshbe-badge'], [id*='yeshbe-badge']").forEach(el => {
          if (!el.closest("header, main, footer, nav")) el.style.display = "none";
        });
      } catch (e) {}
    };
    killBadge();
    const obs = new MutationObserver(killBadge);
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    setDeskSearch(false);
    setMobSearch(false);
  }, [currentPage]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") { setDeskSearch(false); setMobSearch(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobSearch ? "hidden" : "";
    if (mobSearch && mobRef.current) mobRef.current.focus();
    return () => { document.body.style.overflow = ""; };
  }, [mobSearch]);

  useEffect(() => {
    if (deskSearch && deskRef.current) deskRef.current.focus();
  }, [deskSearch]);

  const goSearch = (value) => {
    const v = (value || "").trim();
    if (currentPage === "Search") {
      try {
        const p = new URLSearchParams(window.location.search);
        if (v) p.set("q", v); else p.delete("q");
        const s = p.toString();
        window.history.replaceState(null, "", window.location.pathname + (s ? "?" + s : ""));
        window.dispatchEvent(new Event("yb-search"));
      } catch (e) {}
      return;
    }
    navigateTo("Search", {}, activeLang, v ? { q: v } : {});
  };

  const submit = (e) => {
    e.preventDefault();
    goSearch(q);
    setDeskSearch(false);
    setMobSearch(false);
  };

  const onType = (e) => {
    setQ(e.target.value);
  };

  const iconFor = (name) => {
    if (name === "Search") return <Search size={22} />;
    if (name === "Home") return <Home size={22} />;
    if (name === "Movies") return <Film size={22} />;
    if (name === "Series") return <Tv size={22} />;

    return <Sparkles size={22} />;
  };

  const solid = scrolled || !isHome;
  const showLangs = langs && langs.length > 1;
  const langCode = (l) => (typeof l === "string" ? l : l.code);

  const tabs = [];
  items.forEach((it, i) => {
    tabs.push({ key: it.name, label: it.label, name: it.name, on: currentPage === it.name && !mobSearch });
    if (i === 1 || (items.length < 2 && i === 0)) tabs.push({ key: "__search", label: "Recherche", search: true, on: mobSearch });
  });

  const brandNode = (
    <button type="button" className={t.brandBtn} aria-label={schema.title} onClick={() => navigateTo(homeName)}>
      {schema && schema.icon ? <img src={schema.icon} alt={schema.title} className="h-8 w-auto" /> : null}
      <span className={t.brand} style={{ fontFamily: "var(--font-heading)" }}>{schema ? schema.title : ""}</span>
    </button>
  );

  const langNode = showLangs ? (
    <div className="flex items-center gap-1" role="group" aria-label="Langue">
      {langs.map(l => (
        <button key={langCode(l)} type="button" onClick={() => switchLang(langCode(l))}
          className={t.lang + " " + (langCode(l) === activeLang ? t.langOn : t.langOff)}>
          {langCode(l)}
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div dir={dir} className={t.root}>
      <header className={t.header + " " + (solid ? t.headerSolid : t.headerClear)}>
        <div className={t.bar}>
          {brandNode}
          <nav className={t.links} aria-label="Navigation principale">
            {items.map(it => {
              const on = currentPage === it.name;
              return (
                <button key={it.name} type="button" onClick={() => navigateTo(it.name)}
                  className={on ? t.linkOn : t.link} aria-current={on ? "page" : undefined}>
                  {it.label}
                  {on ? <span className={t.underline} /> : null}
                </button>
              );
            })}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <form onSubmit={submit} className={t.searchForm + " " + (deskSearch ? t.searchOpen : t.searchShut) + " hidden md:flex"} role="search">
              <button type="button" className={t.iconBtn + " shrink-0"} aria-label="Rechercher" aria-expanded={deskSearch}
                onClick={() => (deskSearch && q.trim() ? submit({ preventDefault() {} }) : setDeskSearch(!deskSearch))}>
                <Search size={20} />
              </button>
              <input ref={deskRef} value={q} onChange={onType} placeholder="Rechercher un film"
                tabIndex={deskSearch ? 0 : -1} className={t.searchInput} />
            </form>
            <button type="button" className={t.iconBtn + " md:hidden"} aria-label="Rechercher" onClick={() => setMobSearch(true)}>
              <Search size={20} />
            </button>

            {langNode}
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobSearch ? (
          <motion.div key="ov" className={t.overlay}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            role="dialog" aria-modal="true" aria-label="Recherche">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Recherche</span>
              <button type="button" className={t.iconBtn} aria-label="Fermer" onClick={() => setMobSearch(false)}>
                <X size={22} />
              </button>
            </div>
            <form onSubmit={submit} className="mt-10 border-b border-white/20 pb-3">
              <input ref={mobRef} value={q} onChange={onType} placeholder="Un titre, un genre…"
                className={t.ovInput} style={{ fontFamily: "var(--font-heading)" }} />
            </form>
            <button type="button" onClick={submit}
              className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-btn-primary-bg px-8 text-base font-semibold text-btn-primary-text transition hover:bg-btn-primary-hover">
              <Search size={18} /> Rechercher
            </button>
            <div className="mt-10 flex flex-col gap-1">
              {items.map(it => (
                <button key={it.name} type="button" onClick={() => { setMobSearch(false); navigateTo(it.name); }}
                  className="min-h-12 text-start text-3xl tracking-wider text-white/80 transition hover:text-white"
                  style={{ fontFamily: "var(--font-heading)" }}>
                  {it.label}
                </button>
              ))}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <main className={t.main + (isHome ? "" : " pt-16 md:pt-20")}>{children}</main>

      <footer className={t.footer}>
        <div className={t.fWrap}>
          <div className={t.fGrid}>
            <div className="md:col-span-6">
              <div className={t.fBrand} style={{ fontFamily: "var(--font-heading)" }}>{schema ? schema.title : ""}</div>
              <p className={t.fLine}>Un catalogue de films à parcourir par genre, une recherche rapide et un lecteur vidéo soigné.</p>
            </div>
            <div className="md:col-span-3">
              <p className={t.fHead}>Explorer</p>
              <ul className="mt-4 flex flex-col gap-2">
                {items.map(it => (
                  <li key={it.name}>
                    <button type="button" className={t.fLink} onClick={() => navigateTo(it.name)}>{it.label}</button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-3">
              <p className={t.fHead}>À l'affiche</p>
              <button type="button" onClick={() => navigateTo("Movies")}
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-btn-primary-bg px-6 text-sm font-semibold text-btn-primary-text transition hover:bg-btn-primary-hover">
                <Play size={16} /> Voir les films
              </button>
            </div>
          </div>
          <div className={t.fBottom}>
            <span>© {new Date().getFullYear()} {schema ? schema.title : ""}</span>
            <span className="uppercase tracking-[0.2em]">Cinéma · Streaming</span>
          </div>
        </div>
      </footer>

      <nav className={t.tabbar} style={{ paddingBottom: "env(safe-area-inset-bottom)" }} aria-label="Navigation mobile">
        {tabs.map(tab => (
          <button key={tab.key} type="button" aria-current={tab.on && !tab.search ? "page" : undefined}
            className={t.tab + " " + (tab.on ? t.tabOn : t.tabOff)}
            onClick={() => (tab.search ? setMobSearch(true) : navigateTo(tab.name))}>
            {tab.on ? <span className={t.dot} /> : null}
            {tab.search ? <Search size={22} /> : iconFor(tab.name)}
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}