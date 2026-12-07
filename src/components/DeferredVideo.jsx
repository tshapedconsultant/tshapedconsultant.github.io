import { useEffect, useRef, useState } from "react";
import { acquireVideoSlot } from "../lib/videoSlot.js";

function shouldPrefetchVideo() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!connection) return true;
  if (connection.saveData) return false;
  return connection.effectiveType !== "slow-2g" && connection.effectiveType !== "2g";
}

function attachSource(video, { src, poster, captions, captionsLabel }) {
  if (video.dataset.loaded === "1") return;
  video.dataset.loaded = "1";
  if (poster) video.poster = poster;
  const source = document.createElement("source");
  source.src = src;
  source.type = "video/mp4";
  video.appendChild(source);
  if (captions) {
    const track = document.createElement("track");
    track.kind = "subtitles";
    track.src = captions;
    track.srclang = "es";
    track.label = captionsLabel || "Español";
    track.default = true;
    video.appendChild(track);
  }
  video.preload = "auto";
  video.load();
}

function detachSource(video) {
  video.pause();
  video.preload = "none";
  video.removeAttribute("poster");
  while (video.firstChild) video.removeChild(video.firstChild);
  delete video.dataset.loaded;
  video.load();
}

export default function DeferredVideo({
  src,
  poster,
  width,
  height,
  label,
  captions,
  captionsLabel,
}) {
  const hostRef = useRef(null);
  const videoRef = useRef(null);
  const releaseRef = useRef(null);
  const engagedRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const [armed, setArmed] = useState(false);
  const [frameReady, setFrameReady] = useState(false);
  const media = { src, poster, captions, captionsLabel };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const details = host.closest("details");
    const publish = (onScreen) => {
      const open = !details || details.open;
      setVisible(open && onScreen);
    };
    if (details?.open) {
      const rect = host.getBoundingClientRect();
      publish(rect.height > 0 && rect.top < window.innerHeight + 240 && rect.bottom > -240);
    }
    const onToggle = () => {
      if (!details.open) publish(false);
    };
    details?.addEventListener("toggle", onToggle);
    const observer = new IntersectionObserver(
      (entries) => publish(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "240px 0px", threshold: 0 }
    );
    observer.observe(host);
    return () => {
      observer.disconnect();
      details?.removeEventListener("toggle", onToggle);
    };
  }, []);

  useEffect(() => {
    if (!visible || armed || !shouldPrefetchVideo()) return undefined;
    let cancelled = false;
    let idle = 0;
    let timer = 0;
    const begin = () => {
      acquireVideoSlot().then((release) => {
        if (cancelled || videoRef.current?.dataset.loaded === "1") {
          release();
          return;
        }
        releaseRef.current = release;
        setArmed(true);
      });
    };
    const schedule = () => {
      if (cancelled) return;
      if (typeof requestIdleCallback === "function") idle = requestIdleCallback(begin, { timeout: 1200 });
      else timer = window.setTimeout(begin, 400);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      if (idle && typeof cancelIdleCallback === "function") cancelIdleCallback(idle);
      if (timer) window.clearTimeout(timer);
    };
  }, [visible, armed]);

  useEffect(() => {
    if (!armed || engagedRef.current) return undefined;
    const host = hostRef.current;
    const video = videoRef.current;
    if (!host || !video) return undefined;
    const details = host.closest("details");
    const releaseSlot = () => {
      const done = releaseRef.current;
      releaseRef.current = null;
      done?.();
    };
    const park = () => {
      if (engagedRef.current) return;
      const closed = Boolean(details && !details.open);
      const rect = host.getBoundingClientRect();
      const far = rect.bottom < -1400 || rect.top > window.innerHeight + 1400;
      if (!closed && !far) return;
      detachSource(video);
      setArmed(false);
      setFrameReady(false);
      releaseSlot();
    };
    window.addEventListener("scroll", park, { passive: true });
    details?.addEventListener("toggle", park);
    return () => {
      window.removeEventListener("scroll", park);
      details?.removeEventListener("toggle", park);
    };
  }, [armed]);

  useEffect(() => {
    if (!armed) return undefined;
    const video = videoRef.current;
    if (!video) return undefined;
    attachSource(video, media);
    const release = () => {
      const done = releaseRef.current;
      releaseRef.current = null;
      done?.();
    };
    video.addEventListener("canplaythrough", release, { once: true });
    video.addEventListener("error", release, { once: true });
    const timer = window.setTimeout(release, 12000);
    return () => {
      window.clearTimeout(timer);
      video.removeEventListener("canplaythrough", release);
      video.removeEventListener("error", release);
      if (!video.isConnected) release();
    };
  }, [armed, src, poster, captions, captionsLabel]);

  function onPointerDown() {
    const video = videoRef.current;
    engagedRef.current = true;
    if (!video || video.dataset.loaded === "1") return;
    attachSource(video, media);
    setArmed(true);
    const start = () => video.play().catch(() => {});
    video.addEventListener("loadeddata", start, { once: true });
    start();
  }

  return (
    <div ref={hostRef} className="deferred-video">
      <video
        ref={videoRef}
        controls
        playsInline
        preload={armed ? "auto" : "none"}
        poster={armed ? poster : undefined}
        width={width}
        height={height}
        aria-label={label}
        style={{ aspectRatio: `${width} / ${height}` }}
        onPointerDown={onPointerDown}
        onLoadedData={() => setFrameReady(true)}
      />
      {visible && poster && !frameReady ? (
        <img
          className="deferred-video-poster"
          src={poster}
          alt=""
          width={width}
          height={height}
          decoding="async"
        />
      ) : null}
    </div>
  );
}
