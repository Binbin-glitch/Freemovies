/* @yb-template EmptyState v1 fr – from the YeshBe component library. This copy is the app's own: change it freely. */
function EmptyState({
  title = null,
  text = null,
  actionLabel = null,
  onAction = null,
  href = null,
  secondaryLabel = null,
  onSecondary = null,
  secondaryHref = null,
  icon = null,
  emoji = null,
  actionIcon = "plus",
  variant = "classic",
  size = "md",
  animate = true,
  labels,
}) {
  const L = Object.assign({
    title: "Rien pour le moment",
    text: "Lorsque des éléments seront ajoutés, ils apparaîtront ici.",
    action: "",
    secondaryAction: "",
    illustration: "Illustration d’une boîte vide",
  }, labels);

  const str = (v) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
  const url = (v) => {
    const s = str(v);
    return /^(https?:\/\/|\/|#)/i.test(s) ? s : "";
  };

  const reduced = useMemo(() => {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }, []);

  const heading = title === null || title === undefined ? L.title : str(title);
  const body = text === null || text === undefined ? L.text : str(text);
  const primaryText = str(actionLabel) || str(L.action);
  const secondaryText = str(secondaryLabel) || str(L.secondaryAction);
  const primaryHref = url(href);
  const secondaryUrl = url(secondaryHref);
  const canPrimary = !!primaryText && (!!primaryHref || typeof onAction === "function");
  const canSecondary = !!secondaryText && (!!secondaryUrl || typeof onSecondary === "function");

  const v = variant === "glow" || variant === "illustration" ? variant : "classic";
  const compact = size === "sm";
  const emojiText = str(emoji);
  const hasIcon = React.isValidElement(icon);
  const showIllustration = v === "illustration" && !hasIcon && !emojiText;

  const cardCls =
    v === "glow"
      ? "border border-primary/25 bg-surface"
      : "border border-dashed border-border bg-surface";
  const cardStyle =
    v === "glow"
      ? { boxShadow: "inset 0 0 40px color-mix(in srgb, var(--primary) 8%, transparent)" }
      : undefined;

  const circleCls =
    v === "glow"
      ? "bg-gradient-to-br from-primary/30 to-accent/20 text-primary"
      : "bg-primary-light text-primary";
  const circleStyle =
    v === "glow"
      ? { boxShadow: "0 0 40px color-mix(in srgb, var(--primary) 35%, transparent)" }
      : { boxShadow: "0 0 0 6px color-mix(in srgb, var(--primary) 8%, transparent)" };
  const circleSize = compact ? "h-14 w-14 text-2xl" : v === "glow" ? "h-20 w-20 text-4xl" : "h-16 w-16 text-3xl";

  const btnBase =
    "inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
  const primaryCls = btnBase + " bg-primary text-primary-text hover:bg-primary-hover";
  const secondaryCls = btnBase + " border border-border bg-transparent text-text hover:bg-surface-2";

  const ActionIcon = () => {
    if (actionIcon === "arrow") return <ArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />;
    if (actionIcon === "plus") return <Plus size={16} aria-hidden="true" />;
    return null;
  };

  const renderAction = (label, link, handler, cls, withIcon) => {
    const inner = (
      <>
        {withIcon ? <ActionIcon /> : null}
        {label}
      </>
    );
    if (link) {
      return (
        <a href={link} onClick={typeof handler === "function" ? handler : undefined} className={cls}>
          {inner}
        </a>
      );
    }
    return (
      <button type="button" onClick={handler} className={cls}>
        {inner}
      </button>
    );
  };

  const Wrapper = animate && !reduced ? motion.div : "div";
  const motionProps =
    animate && !reduced
      ? {
          initial: { opacity: 0, y: 16 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true },
          transition: { duration: 0.35 },
        }
      : {};

  return (
    <Wrapper
      role="status"
      {...motionProps}
      style={cardStyle}
      className={
        "mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-2xl text-center " +
        cardCls +
        (compact ? " px-4 py-8" : " px-6 py-12")
      }
    >
      {showIllustration ? (
        <svg width="132" height="96" viewBox="0 0 132 96" fill="none" role="img" aria-label={L.illustration}>
          <circle cx="66" cy="48" r="44" fill="var(--primary-light)" />
          <rect x="40" y="38" width="52" height="34" rx="7" fill="var(--surface-2)" stroke="var(--border)" strokeWidth="2" />
          <path d="M40 45 L50 28 H82 L92 45 Z" fill="var(--surface)" stroke="var(--border)" strokeWidth="2" strokeLinejoin="round" />
          <rect x="58" y="50" width="16" height="5" rx="2.5" fill="var(--primary)" opacity="0.5" />
          <circle cx="104" cy="24" r="4" fill="var(--primary)" />
          <circle cx="24" cy="66" r="3" fill="var(--primary)" opacity="0.6" />
          <path d="M26 28 v8 M22 32 h8" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : (
        <span className={"flex items-center justify-center rounded-full " + circleCls + " " + circleSize} style={circleStyle}>
          {hasIcon ? icon : emojiText ? <span aria-hidden="true">{emojiText}</span> : <Inbox size={compact ? 24 : 30} aria-hidden="true" />}
        </span>
      )}

      {heading ? (
        <h3 className={"font-semibold leading-tight tracking-tight text-text " + (compact ? "text-base" : "text-lg")}>{heading}</h3>
      ) : null}
      {body ? <p className="max-w-sm text-sm leading-relaxed text-text-secondary">{body}</p> : null}

      {canPrimary || canSecondary ? (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {canPrimary ? renderAction(primaryText, primaryHref, onAction, primaryCls, true) : null}
          {canSecondary ? renderAction(secondaryText, secondaryUrl, onSecondary, secondaryCls, false) : null}
        </div>
      ) : null}
    </Wrapper>
  );
}
