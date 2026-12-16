function EmbedPlayer({ src, poster, title, autoPlay = false, labels = {} }) {
  const L = Object.assign({
    play: "Lire la vidéo",
    empty: "Aucune vidéo disponible pour le moment",
    open: "Ouvrir la vidéo"
  }, labels);

  const toEmbed = (raw) => {
    const s = String(raw || "").trim();
    if (!s) return { kind: "none", url: "" };
    let m = s.match(/archive\.org\/(?:details|embed)\/([^\s?#]+)/i);
    if (m) return { kind: "iframe", url: "https://archive.org/embed/" + m[1].replace(/\/+$/, "") };
    m = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/i);
    if (m) return { kind: "iframe", url: "https://www.youtube-nocookie.com/embed/" + m[1] + "?rel=0&playsinline=1&modestbranding=1" };
    m = s.match(/drive\.google\.com\/file\/d\/([\w-]+)/i) || s.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([\w-]+)/i);
    if (m) return { kind: "iframe", url: "https://drive.google.com/file/d/" + m[1] + "/preview" };
    m = s.match(/(?:dailymotion\.com\/(?:embed\/)?video\/|dai\.ly\/)([a-zA-Z0-9]+)/i);
    if (m) return { kind: "iframe", url: "https://www.dailymotion.com/embed/video/" + m[1] };
    m = s.match(/vimeo\.com\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d+)/i);
    if (m) return { kind: "iframe", url: "https://player.vimeo.com/video/" + m[1] };
    if (/\.(mp4|webm|ogg|m3u8)(\?|#|$)/i.test(s)) return { kind: "file", url: s };
    if (/^https?:\/\//i.test(s)) return { kind: "iframe", url: s };
    return { kind: "none", url: "" };
  };

  const info = useMemo(() => toEmbed(src), [src]);
  const [on, setOn] = useState(!!autoPlay);
  useEffect(() => { setOn(!!autoPlay); }, [src, autoPlay]);

  const frame = "relative w-full overflow-hidden rounded-[14px] bg-black aspect-video";

  if (info.kind === "none") {
    return (
      <div className={frame + " flex items-center justify-center text-text-muted"}>
        <div className="flex flex-col items-center gap-2 px-4 text-center">
          <Film size={32} />
          <span className="text-sm">{L.empty}</span>
        </div>
      </div>
    );
  }

  if (info.kind === "file") {
    return (
      <div className={frame}>
        <video key={info.url} src={info.url} poster={poster} controls playsInline autoPlay={!!autoPlay} className="absolute inset-0 h-full w-full bg-black object-contain" />
      </div>
    );
  }

  return (
    <div className={frame}>
      {on ? (
        <iframe
          key={info.url}
          src={info.url + (info.url.indexOf("?") === -1 ? "?" : "&") + "autoplay=1"}
          title={title || L.play}
          className="absolute inset-0 h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" onClick={() => setOn(true)} aria-label={L.play} className="group absolute inset-0 block h-full w-full focus:outline-none">
          {poster ? <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <span className="absolute inset-0 bg-gradient-to-br from-surface to-surface-3" />}
          <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-text shadow-2xl transition group-hover:scale-110 sm:h-20 sm:w-20">
              <Play size={30} className="ms-1 fill-current" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}