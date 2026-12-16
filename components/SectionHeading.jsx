/* SectionHeading – marquee-style heading for a row or page header: { eyebrow, title, subtitle, action (optional node such as a link or arrows, shown at the end), size ('md' row title | 'lg' page title), align ('start' | 'center') } */
function SectionHeading({ eyebrow, title, subtitle, action, size = 'md', align = 'start' }) {
  const center = align === 'center';
  const titleSize = size === 'lg' ? 'text-5xl sm:text-7xl' : 'text-3xl sm:text-4xl';
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={'flex items-end gap-4 px-4 sm:px-8 ' + (center ? 'justify-center text-center' : 'justify-between text-start')}
    >
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>}
        <h2 className={'leading-none tracking-wider text-text ' + titleSize} style={{ fontFamily: 'var(--font-heading)' }}>{title}</h2>
        {subtitle && <p className={'mt-2 max-w-xl text-base text-text-secondary ' + (center ? 'mx-auto' : '')}>{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 text-sm text-primary">{action}</div>}
    </motion.div>
  );
}
