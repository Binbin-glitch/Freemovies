/* PosterCard – one film as a tall 2:3 poster with hover glow: { image, title, badge, meta, progress (0-100, optional), href, onClick } */
function PosterCard({ image, title = '', badge, meta, progress, href, onClick }) {
  const Tag = href ? 'a' : 'button';
  const hasProgress = typeof progress === 'number' && progress > 0;
  return (
    <Tag
      href={href}
      onClick={onClick}
      type={href ? undefined : 'button'}
      className="group block w-full text-start focus-visible:outline-none"
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-[8px] bg-surface-3 shadow-md transition duration-300 ease-out group-hover:scale-[1.06] group-hover:shadow-[0_0_32px_rgba(167,139,250,0.45)] group-focus-visible:scale-[1.06] group-focus-visible:ring-2 group-focus-visible:ring-primary">
        {image ? (
          <img src={image} alt={title} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface to-surface-3 text-text-muted">
            <Film size={40} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />
        {badge && (
          <span className="absolute start-2 top-2 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary backdrop-blur">
            {badge}
          </span>
        )}
        {hasProgress && (
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, progress)} className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
            <div className="h-full bg-accent" style={{ width: Math.min(100, progress) + '%' }} />
          </div>
        )}
      </div>
      <div className="mt-3 px-0.5">
        <h3 className="truncate text-xl leading-tight tracking-wider text-text" style={{ fontFamily: 'var(--font-heading)' }}>{title}</h3>
        {meta && <p className="mt-0.5 truncate text-sm text-text-secondary">{meta}</p>}
      </div>
    </Tag>
  );
}
