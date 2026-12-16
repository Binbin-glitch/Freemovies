/* FilmMeta – compact meta line for a film: { year, durationText (already formatted, e.g. "112 min"), genre (badge text), size ('sm' | 'md'), className } */
function FilmMeta({ year, durationText, genre, size = 'md', className = '' }) {
  const items = [year, durationText].filter(Boolean);
  const text = size === 'sm' ? 'text-xs' : 'text-sm sm:text-base';
  return (
    <div className={'flex flex-wrap items-center gap-x-3 gap-y-2 text-text-secondary ' + text + ' ' + className}>
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-3">
          {i > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-text-muted" />}
          {item}
        </span>
      ))}
      {genre && (
        <span className="rounded-full border border-primary/40 bg-primary-light px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-primary">
          {genre}
        </span>
      )}
    </div>
  );
}
