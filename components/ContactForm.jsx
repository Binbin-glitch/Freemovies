/* @yb-template ContactForm v2 fr – from the YeshBe component library. This copy is the app's own: change it freely. */
function ContactForm({
  collection = "ContactMessage",
  fields,
  layout = "split",
  email,
  phone,
  address,
  hours,
  publicSave,
  extra = {},
  onSent,
  labels = {},
}) {
  const L = Object.assign({
    /* ★ fr – this copy's own words; labels={{ … }} still overrides any of them */
    title: "Contactez-nous",
    subtitle: "Envoyez-nous un message et nous vous répondrons.",
    name: "Nom",
    email: "E-mail",
    phone: "Téléphone",
    message: "Message",
    messagePh: "Comment pouvons-nous vous aider ?",
    send: "Envoyer le message",
    sending: "Envoi…",
    required: "Obligatoire",
    badEmail: "Saisissez une adresse e-mail valide",
    optional: "facultatif",
    select: "Choisir…",
    failed: "Votre message n'a pas été envoyé. Veuillez réessayer.",
    done: "Message envoyé",
    doneSub: "Merci de nous avoir contactés. Nous vous répondrons dès que possible.",
    another: "Envoyer un autre message",
    emailLabel: "E-mail",
    phoneLabel: "Téléphone",
    addressLabel: "Adresse",
    hoursLabel: "Horaires d'ouverture",
  }, labels);

  const loggedIn = typeof isLoggedIn !== "undefined" && !!isLoggedIn;
  const me = (typeof user !== "undefined" && user) || {};
  const usePublic = publicSave != null ? publicSave : !loggedIn;
  const rtl = (typeof dir !== "undefined" && dir === "rtl") || (typeof document !== "undefined" && document.documentElement.dir === "rtl");
  const reduce = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const list = (Array.isArray(fields) && fields.length ? fields : [
    { key: "name", label: L.name, required: true, autoComplete: "name" },
    { key: "email", label: L.email, type: "email", required: true, autoComplete: "email" },
    { key: "phone", label: L.phone, type: "tel", autoComplete: "tel" },
    { key: "message", label: L.message, type: "textarea", required: true, placeholder: L.messagePh },
  ]).filter((f) => f && f.key);

  const blankForm = () => {
    const o = {};
    list.forEach((f) => {
      o[f.key] = f.type === "checkbox" ? false : "";
      if (loggedIn && f.key === "name" && me.name) o[f.key] = me.name;
      if (loggedIn && f.type === "email" && me.email) o[f.key] = me.email;
    });
    return o;
  };
  const [form, setForm] = useState(blankForm);
  const [trap, setTrap] = useState("");
  const [touched, setTouched] = useState({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const bornAt = useRef(Date.now());
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const blank = (v) => v == null || v === false || (typeof v === "string" && !v.trim());
  const errs = {};
  list.forEach((f) => {
    const v = form[f.key];
    if (f.required && blank(v)) errs[f.key] = L.required;
    else if (f.type === "email" && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v).trim())) errs[f.key] = L.badEmail;
  });
  const show = (k) => (tried || touched[k]) && errs[k];

  async function onSubmit(e) {
    e.preventDefault();
    setTried(true); setError("");
    const bad = Object.keys(errs);
    if (bad.length) {
      const el = typeof document !== "undefined" && document.getElementById("yb-contact-" + bad[0]);
      if (el && el.focus) el.focus();
      return;
    }
    /* a bot filled the hidden field or submitted inhumanly fast – pretend it worked, save nothing */
    if (trap || Date.now() - bornAt.current < 1500) { setDone(true); return; }
    setBusy(true);
    const payload = { ...extra };
    list.forEach((f) => {
      let v = form[f.key];
      if (typeof v === "string") v = v.trim();
      if (f.type === "number" && v !== "") v = Number(v);
      if (v !== "" && v != null) payload[f.key] = v;
    });
    try {
      if (usePublic) await sdk.savePublic(collection, payload); else await sdk.save(collection, payload);
      if (!alive.current) return;
      setDone(true);
      onSent && onSent(payload);
    } catch (e2) {
      if (alive.current) setError((e2 && e2.message) || L.failed);
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  function reset() { setForm(blankForm()); setTouched({}); setTried(false); setError(""); setDone(false); bornAt.current = Date.now(); }

  /* ---------- render helpers (plain functions, not components – keeps input focus) ---------- */
  const ring = (err) => (err ? "border-error focus:ring-error/15" : "border-border focus:border-primary focus:ring-primary/15");
  const base = "w-full rounded-xl border bg-surface text-[15px] text-text shadow-sm transition placeholder:text-text-muted focus:outline-none focus:ring-4 ";

  const control = (f) => {
    const id = "yb-contact-" + f.key; const err = show(f.key);
    const common = { id, name: f.key, onBlur: () => setTouched((t) => ({ ...t, [f.key]: true })), "aria-invalid": !!err,
                     "aria-describedby": err ? id + "-err" : undefined, autoComplete: f.autoComplete };
    if (f.type === "textarea") {
      return <textarea rows={f.rows || 5} {...common} value={form[f.key]} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)}
                       className={base + "min-h-[132px] resize-y px-3.5 py-3 leading-relaxed " + ring(err)} />;
    }
    if (f.type === "select") {
      return (
        <div className="relative">
          <select {...common} value={form[f.key]} onChange={(e) => set(f.key, e.target.value)} className={base + "h-11 appearance-none ps-3.5 pe-10 " + ring(err)}>
            <option value="">{f.placeholder || L.select}</option>
            {(f.options || []).map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-text-muted" />
        </div>
      );
    }
    return <input type={f.type || "text"} {...common} value={form[f.key]} placeholder={f.placeholder}
                  inputMode={f.type === "email" ? "email" : f.type === "tel" ? "tel" : undefined}
                  onChange={(e) => set(f.key, e.target.value)} className={base + "h-11 px-3.5 " + ring(err)} />;
  };

  const fieldBlock = (f) => {
    const id = "yb-contact-" + f.key; const err = show(f.key);
    const wide = f.type === "textarea" || f.type === "checkbox" || f.wide;
    if (f.type === "checkbox") {
      return (
        <div key={f.key} className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={id} className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-text-secondary">
            <input type="checkbox" id={id} checked={!!form[f.key]} onChange={(e) => set(f.key, e.target.checked)}
                   className="h-[18px] w-[18px] shrink-0 rounded accent-[var(--primary)]" />
            <span>{f.text || f.label}{f.required && <span className="text-error"> *</span>}</span>
          </label>
          {err && <p id={id + "-err"} className="flex items-center gap-1 text-xs text-error"><AlertCircle size={13} />{err}</p>}
        </div>
      );
    }
    return (
      <div key={f.key} className={"flex flex-col gap-1.5 " + (wide ? "sm:col-span-2" : "")}>
        <label htmlFor={id} className="text-sm font-medium text-text">
          {f.label}{!f.required && <span className="ms-1 font-normal text-text-muted">({L.optional})</span>}
        </label>
        {control(f)}
        {err && <p id={id + "-err"} className="flex items-center gap-1 text-xs text-error"><AlertCircle size={13} />{err}</p>}
      </div>
    );
  };

  const MapIcon = typeof MapPin !== "undefined" ? MapPin : Home;
  const info = [
    email && { k: "email", icon: <Mail size={18} />, label: L.emailLabel, value: email, href: "mailto:" + email },
    phone && { k: "phone", icon: <Phone size={18} />, label: L.phoneLabel, value: phone, href: "tel:" + String(phone).replace(/[^\d+]/g, "") },
    address && { k: "address", icon: <MapIcon size={18} />, label: L.addressLabel, value: address,
                 href: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address), external: true },
    hours && { k: "hours", icon: <Clock size={18} />, label: L.hoursLabel, value: Array.isArray(hours) ? hours.join("\n") : hours },
  ].filter(Boolean);

  const infoItem = (it, compact) => {
    const inner = (
      <>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">{it.icon}</span>
        <span className="min-w-0">
          <span className="block text-xs font-medium text-text-muted">{it.label}</span>
          <span className={"mt-0.5 block whitespace-pre-line break-words text-[15px] text-text " + (compact ? "" : "leading-relaxed")}>{it.value}</span>
        </span>
      </>
    );
    const cls = "flex items-start gap-3.5 rounded-2xl p-3 -m-3 text-start transition";
    return it.href ? (
      <a key={it.k} href={it.href} target={it.external ? "_blank" : undefined} rel={it.external ? "noopener noreferrer" : undefined}
         className={cls + " hover:bg-surface-2"}>{inner}</a>
    ) : <div key={it.k} className={cls}>{inner}</div>;
  };

  const success = (
    <div className="flex min-h-[340px] flex-col items-center justify-center px-2 py-10 text-center" role="status">
      <div className="relative mb-6 h-16 w-16">
        {!reduce && <span aria-hidden="true" className="yb-contact-ring absolute inset-0 rounded-full bg-success-light" />}
        <span className={"relative flex h-16 w-16 items-center justify-center rounded-full bg-success-light text-success " + (reduce ? "" : "yb-contact-pop")}>
          <span className={reduce ? "" : "yb-contact-tick"}><Check size={30} strokeWidth={2.5} /></span>
        </span>
      </div>
      <h3 className="text-xl font-semibold tracking-tight text-text">{L.done}</h3>
      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-text-secondary">{L.doneSub}</p>
      <button type="button" onClick={reset}
              className="mt-7 min-h-[44px] rounded-xl border border-border px-5 text-sm font-medium text-text transition hover:bg-surface-2">{L.another}</button>
    </div>
  );

  const formEl = (
    <form onSubmit={onSubmit} noValidate className="relative">
      {/* honeypot – invisible to people, irresistible to bots */}
      <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none", insetInlineStart: -9999 }}>
        <label htmlFor="yb-contact-website">Website</label>
        <input id="yb-contact-website" type="text" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{list.map(fieldBlock)}</div>
      {error && (
        <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-error/20 bg-error-light px-3.5 py-3 text-sm text-error-text">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /><span>{error}</span>
        </div>
      )}
      <button type="submit" disabled={busy}
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-medium text-primary-text shadow-sm transition hover:bg-primary-hover focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto">
        {busy ? <Loader2 size={17} className="animate-spin" /> : <Send size={16} className={rtl ? "-scale-x-100" : ""} />}
        {busy ? L.sending : L.send}
      </button>
    </form>
  );

  const card = <div className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-8">{done ? success : formEl}</div>;
  const css = (
    <style>{`
      .yb-contact-pop{animation:yb-contact-pop .55s cubic-bezier(.34,1.56,.64,1) both}
      .yb-contact-tick{display:inline-flex;animation:yb-contact-tick .5s .15s cubic-bezier(.34,1.56,.64,1) both}
      .yb-contact-ring{animation:yb-contact-ring 1.1s .1s ease-out both}
      @keyframes yb-contact-pop{from{transform:scale(.6)}to{transform:scale(1)}}
      @keyframes yb-contact-tick{from{transform:scale(.3) rotate(-25deg)}to{transform:scale(1) rotate(0)}}
      @keyframes yb-contact-ring{from{transform:scale(1);opacity:.9}to{transform:scale(1.9);opacity:0}}
      @media (prefers-reduced-motion: reduce){.yb-contact-pop,.yb-contact-tick,.yb-contact-ring{animation:none}.yb-contact-ring{opacity:0}}
    `}</style>
  );
  const heading = (center) => (
    <div className={center ? "mx-auto max-w-xl text-center" : ""}>
      {L.title && <h2 className="text-3xl font-semibold tracking-tight text-text md:text-4xl">{L.title}</h2>}
      {L.subtitle && <p className="mt-3 text-base leading-relaxed text-text-secondary md:text-lg">{L.subtitle}</p>}
    </div>
  );

  if (layout === "split" && info.length) {
    return (
      <section className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        {css}
        <div className="flex flex-col gap-8 lg:pt-4">
          {heading(false)}
          <div className="flex flex-col gap-6">{info.map((it) => infoItem(it, false))}</div>
        </div>
        {card}
      </section>
    );
  }

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-8">
      {css}
      {heading(true)}
      {info.length > 0 && (
        <div className="grid gap-x-6 gap-y-5 rounded-3xl border border-border bg-surface-2 p-5 sm:grid-cols-2 sm:p-6">
          {info.map((it) => infoItem(it, true))}
        </div>
      )}
      {card}
    </section>
  );
}
