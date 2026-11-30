"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Gift, Heart, Lock, Sparkles, X } from "lucide-react";
import canvasConfetti from "canvas-confetti";
import type { DoorWithStatus } from "@/src/lib/doorsService";
import { getSavedDoorState, updateDoorStatus } from "@/src/lib/doorStorage";

const GOLD = "#FACC15";
const RED = "#E11D48";
const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 700'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%23f4a7c2'/%3E%3Cstop offset='1' stop-color='%23c084fc'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1200' height='700' fill='url(%23g)'/%3E%3Ctext x='600' y='390' text-anchor='middle' font-size='170' fill='white'%3E%E2%99%A5%3C/text%3E%3C/svg%3E";

const HEARTS = Array.from({ length: 80 }, (_, index) => ({
  id: index,
  left: `${(index * 37 + 7) % 98}%`,
  top: `${(index * 53 + 5) % 96}%`,
  size: `${0.58 + (index % 5) * 0.16}rem`,
  delay: `${-((index * 1.37) % 12)}s`,
  duration: `${9 + (index % 5) * 2}s`,
  symbol: index % 2 ? "♡" : "♥",
}));

const MODAL_HEARTS = Array.from({ length: 35 }, (_, index) => ({
  id: index,
  left: `${(index * 31 + 8) % 94}%`,
  top: `${(index * 47 + 6) % 92}%`,
  size: `${0.55 + (index % 4) * 0.14}rem`,
  delay: `${-((index * 1.3) % 9)}s`,
  duration: `${8 + (index % 4) * 2}s`,
}));

function getBowColors(day: number) {
  if (day === 24) return { fill: "#E11D48", stroke: "#881337" };
  if (day % 3 === 1) return { fill: "#FFF1F5", stroke: "#9F1239" };
  if (day % 3 === 2) return { fill: "#BE185D", stroke: "#831843" };
  return { fill: "#EDE9FE", stroke: "#5B21B6" };
}

function SafeImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- La imagen puede ser una URL de Supabase.
    <img
      src={failed ? FALLBACK_IMAGE : src || FALLBACK_IMAGE}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

function MusicControl({
  playing,
  onToggle,
}: {
  playing: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="music-control"
      onClick={onToggle}
      aria-label={playing ? "Pausar m\u00fasica de fondo" : "Reanudar m\u00fasica de fondo"}
      aria-pressed={playing}
      title={playing ? "Pausar m\u00fasica" : "Reanudar m\u00fasica"}
    >
      {playing ? "Pausar m\u00fasica" : "Reanudar m\u00fasica"}
    </button>
  );
}

export default function Home() {
  const [doors, setDoors] = useState<DoorWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [curtainVisible, setCurtainVisible] = useState(true);
  const [curtainInteractive, setCurtainInteractive] = useState(true);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [selectedDoor, setSelectedDoor] = useState<DoorWithStatus | null>(null);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [albumDay, setAlbumDay] = useState<number | null>(null);
  const [dateString, setDateString] = useState("");
  const [notice, setNotice] = useState("");
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    const audio = new Audio("/musica/amandote.mp3");
    audio.loop = true;
    audio.volume = 0.45;
    audio.preload = "auto";
    audioRef.current = audio;

    const removeRetryListeners = () => {
      window.removeEventListener("pointerdown", retryPlayback);
      window.removeEventListener("keydown", retryPlayback);
    };
    const syncPlayingState = () => setMusicPlaying(!audio.paused && !audio.ended);
    const retryPlayback = () => {
      if (audio.paused) void audio.play().catch(() => setMusicPlaying(false));
    };
    const handlePlay = () => {
      setMusicPlaying(true);
      removeRetryListeners();
    };

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", syncPlayingState);
    audio.addEventListener("ended", syncPlayingState);
    window.addEventListener("pointerdown", retryPlayback);
    window.addEventListener("keydown", retryPlayback);
    void audio.play().catch(() => setMusicPlaying(false));

    return () => {
      removeRetryListeners();
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", syncPlayingState);
      audio.removeEventListener("ended", syncPlayingState);
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play().then(() => setMusicPlaying(true)).catch(() => setMusicPlaying(false));
    } else {
      audio.pause();
      setMusicPlaying(false);
    }
  }, []);

  const refreshDoors = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/doors", { cache: "no-store" });
      if (!response.ok) throw new Error("No se pudo cargar el calendario");
      const result = (await response.json()) as DoorWithStatus[];
      const officialDate = response.headers.get("X-Bogota-Date");
      const dateMatch = officialDate?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (dateMatch) {
        const [, year, month, day] = dateMatch;
        const dateAtBogotaNoon = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 17));
        setDateString(
          new Intl.DateTimeFormat("es-CO", {
            dateStyle: "full",
            timeZone: "America/Bogota",
          }).format(dateAtBogotaNoon),
        );
      } else {
        setDateString("Fecha oficial no disponible");
      }
      setPreviewMode(response.headers.get("X-Preview-Mode") === "active");
      setDoors(
        result
          .map((door) => ({
            ...door,
            isOpened:
              door.status !== "locked" &&
              getSavedDoorState(door.day)?.status === "opened",
          }))
          .sort((a, b) => a.day - b.day),
      );
    } catch (error) {
      console.error("Error al cargar las cajitas:", error);
      setDateString("Fecha oficial no disponible");
      const { mockDoors } = await import("@/src/data/mockDoors");
      setPreviewMode(false);
      setDoors(
        mockDoors
          .map((door) => ({
            ...door,
            phrase: door.phrase ?? door.caption,
            status: "locked" as const,
            isToday: false,
            isSpecial24: door.day === 24,
            isOpened: false,
          }))
          .sort((a, b) => a.day - b.day),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshDoors();
  }, [refreshDoors]);

  useEffect(() => {
    if (loading) return;
    const frame = window.requestAnimationFrame(() => setCurtainOpen(true));
    return () => window.cancelAnimationFrame(frame);
  }, [loading]);

  const openedDoors = useMemo(() => doors.filter((door) => door.isOpened), [doors]);
  const selectedAlbumDoor = useMemo(
    () => openedDoors.find((door) => door.day === albumDay) ?? openedDoors[0] ?? null,
    [albumDay, openedDoors],
  );
  const selectedAlbumIndex = selectedAlbumDoor
    ? openedDoors.findIndex((door) => door.day === selectedAlbumDoor.day)
    : -1;

  const celebrate = useCallback((day: number) => {
    const finalDay = day === 24;
    const colors = finalDay
      ? [GOLD, "#EAB308", RED, "#FFF7D6", "#FFFFFF"]
      : ["#FB7185", "#F9A8D4", "#C4B5FD", RED, GOLD, "#FFFFFF"];
    canvasConfetti({
      particleCount: finalDay ? 240 : 100,
      spread: finalDay ? 130 : 85,
      startVelocity: finalDay ? 48 : 36,
      scalar: finalDay ? 1.5 : 1.1,
      colors,
      origin: { y: 0.58 },
    });
    canvasConfetti({
      particleCount: finalDay ? 100 : 45,
      angle: 60,
      spread: 75,
      startVelocity: 42,
      colors,
      origin: { x: 0, y: 0.72 },
    });
    canvasConfetti({
      particleCount: finalDay ? 100 : 45,
      angle: 120,
      spread: 75,
      startVelocity: 42,
      colors,
      origin: { x: 1, y: 0.72 },
    });
  }, []);

  const openDoor = useCallback(
    async (day: number) => {
      const door = doors.find((item) => item.day === day);
      if (!door) return;
      setNotice("");
      try {
        const response = await fetch(`/api/doors/${day}`, { cache: "no-store" });
        if (response.status === 403) {
          if (previewMode) await refreshDoors();
          setNotice("ey ey ey no te apresures pequeña");
          return;
        }
        if (!response.ok) throw new Error("No se pudo cargar este recuerdo");
        const details = (await response.json()) as Partial<DoorWithStatus>;
        const detailedDoor = { ...door, ...details };
        if (door.isOpened) {
          setSelectedDoor(detailedDoor);
          return;
        }
        const result = await updateDoorStatus(day, "opened");
        if (!result.success) {
          console.error("Error al abrir la cajita:", result.error);
          return;
        }
        const opened = { ...detailedDoor, status: "opened" as const, isOpened: true };
        setDoors((current) => current.map((item) => (item.day === day ? opened : item)));
        celebrate(day);
        setSelectedDoor(opened);
      } catch (error) {
        console.error("Error al abrir la cajita:", error);
        setNotice("No pudimos cargar este recuerdo. Inténtalo de nuevo.");
      }
    },
    [celebrate, doors, previewMode, refreshDoors],
  );

  const endPreview = useCallback(async () => {
    try {
      await fetch("/api/preview", { method: "DELETE" });
      await refreshDoors();
    } catch {
      setNotice("No se pudo cerrar la vista previa. Inténtalo de nuevo.");
    }
  }, [refreshDoors]);

  const closeModal = useCallback(() => setSelectedDoor(null), []);
  const closeAlbum = useCallback(() => setAlbumOpen(false), []);
  const openAlbum = useCallback(() => {
    setAlbumDay(openedDoors[0]?.day ?? null);
    setAlbumOpen(true);
  }, [openedDoors]);

  useEffect(() => {
    if (!selectedDoor && !albumOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedDoor(null);
        setAlbumOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [albumOpen, selectedDoor]);

  return (
    <main className="calendar-shell relative isolate min-h-screen">
      {curtainVisible && (
        <div
          className={`loading-curtain ${curtainInteractive ? "" : "loading-curtain--passive"}`}
          aria-live="polite"
        >
            <div
              aria-hidden="true"
              className={`loading-curtain__sheet loading-curtain__sheet--left ${curtainOpen ? "is-open" : ""}`}
            />
            <div
              aria-hidden="true"
              className={`loading-curtain__sheet loading-curtain__sheet--right ${curtainOpen ? "is-open" : ""}`}
              onTransitionEnd={(event) => {
                if (event.propertyName !== "transform" || !curtainOpen) return;
                setCurtainInteractive(false);
                window.requestAnimationFrame(() => setCurtainVisible(false));
              }}
            />
            <p
              role="status"
              className={`loading-curtain__message font-playfair ${curtainOpen ? "is-fading" : ""}`}
            >
              Cargando nuestra sorpresa...
            </p>
          <MusicControl playing={musicPlaying} onToggle={toggleMusic} />
        </div>
      )}
      {!curtainVisible && <MusicControl playing={musicPlaying} onToggle={toggleMusic} />}

      <div className="floating-hearts" aria-hidden="true">
        {HEARTS.map((heart) => (
          <span
            className="floating-heart"
            key={heart.id}
            style={{
              left: heart.left,
              top: heart.top,
              fontSize: heart.size,
              animationDelay: heart.delay,
              animationDuration: heart.duration,
            }}
          >
            {heart.symbol}
          </span>
        ))}
      </div>

      <header className="page-header relative z-10 mx-auto max-w-5xl px-5 pb-7 pt-12 text-center sm:pt-16">
        <p className="eyebrow">Un diciembre para recordar</p>
        <h1 className="font-playfair mt-3 text-4xl font-bold leading-tight text-rose-950 sm:text-6xl">
          Mi querida Juliana
        </h1>
        <p className="font-playfair mx-auto mt-4 max-w-2xl text-lg italic leading-relaxed text-rose-950/80 sm:text-2xl">
          24 días, 24 recuerdos nuestros y un pedacito de mi corazón.
        </p>
        <button className="album-button mt-6" type="button" onClick={openAlbum}>
          <Heart className="h-4 w-4 fill-current" />
          Ver álbum de recuerdos ({openedDoors.length})
        </button>
        <p className="mt-5 text-sm font-medium capitalize text-rose-950/70">{dateString}</p>
        <div className="preview-controls">
          {previewMode && (
            <div className="preview-active">
              <span>Vista previa activa · sesión de una hora</span>
              <button type="button" onClick={() => void endPreview()}>Cerrar vista previa</button>
            </div>
          )}
        </div>
      </header>

      {notice && (
        <div className="notice-toast" role="alert">
          <Lock aria-hidden="true" className="h-5 w-5 shrink-0" />
          <span>{notice}</span>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setNotice("")}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <section className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="calendar-grid grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {doors.map((door) => {
            const locked = door.status === "locked" && !door.isOpened;
            const status = locked ? "Bloqueada" : door.isOpened ? "Cajita abierta" : "Disponible";
            const title = door.title || `Recuerdo del día ${door.day}`;
            return (
              <button
                className={`gift-card ${door.isOpened ? "is-opened" : ""} ${door.day === 24 ? "gift-card-final" : ""}`}
                key={door.day}
                type="button"
                onClick={() => void openDoor(door.day)}
                aria-label={`${door.day} de diciembre, ${status}: ${title}`}
              >
                <span aria-hidden="true" className="gift-ribbon" />
                <svg
                  aria-hidden="true"
                  className="gift-bow"
                  viewBox="0 0 64 64"
                  style={{
                    fill: getBowColors(door.day).fill,
                    stroke: getBowColors(door.day).stroke,
                  }}
                >
                  <path d="M29 27 19 54l12-8 4-17-6-3Zm7 2 7 25-12-8-3-16 5-2Z" strokeLinejoin="round" />
                  <path d="M30 26C23 12 7 10 7 21c0 9 10 13 25 10l-2-5Zm4 0c7-14 23-16 23-5 0 9-10 13-25 10l2-5Z" strokeLinejoin="round" />
                  <path d="M27 24c0-5 2-8 5-8s5 3 5 8v10c0 4-2 7-5 7s-5-3-5-7V24Z" />
                  <path d="M32 20v20" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.5" />
                </svg>
                <span className="gift-card-content">
                  <span className="gift-card-date">{door.day} diciembre</span>
                  <span className="gift-card-number font-playfair">{door.day}</span>
                  <span className="gift-card-status">
                    {locked ? <Lock /> : door.isOpened ? <Gift /> : <Sparkles />}
                    {status}
                  </span>
                  <span className="gift-card-title font-playfair">{title}</span>
                  <span className="gift-card-phrase font-playfair">
                    {door.phrase || door.caption}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <footer className="relative z-10 px-5 pb-8 text-center">
        <p className="font-playfair text-lg italic text-rose-950">Con amor, siempre tuyo</p>
      </footer>

      {albumOpen && (
        <div className="modal-backdrop" onMouseDown={closeAlbum}>
          <section
            aria-labelledby="album-title"
            aria-modal="true"
            className="album-dialog"
            role="dialog"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="modal-close" type="button" aria-label="Cerrar álbum" onClick={closeAlbum}>
              <X />
            </button>
            <h2 className="font-playfair modal-heading" id="album-title">Nuestros recuerdos</h2>
            {openedDoors.length === 0 ? (
              <p className="text-rose-950/70">Tus recuerdos aparecerán aquí cuando abras una cajita.</p>
            ) : selectedAlbumDoor ? (
              <div className="album-carousel" aria-roledescription="carrusel">
                <div className="album-carousel-viewer">
                  <SafeImage
                    src={selectedAlbumDoor.photoUrl}
                    alt={`Recuerdo del día ${selectedAlbumDoor.day}: ${selectedAlbumDoor.title}`}
                    className="album-carousel-photo"
                  />
                  <button
                    className="album-carousel-nav album-carousel-prev"
                    type="button"
                    aria-label="Foto anterior"
                    disabled={openedDoors.length < 2}
                    onClick={() => {
                      const previous = (selectedAlbumIndex - 1 + openedDoors.length) % openedDoors.length;
                      setAlbumDay(openedDoors[previous].day);
                    }}
                  >
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <button
                    className="album-carousel-nav album-carousel-next"
                    type="button"
                    aria-label="Foto siguiente"
                    disabled={openedDoors.length < 2}
                    onClick={() => {
                      const next = (selectedAlbumIndex + 1) % openedDoors.length;
                      setAlbumDay(openedDoors[next].day);
                    }}
                  >
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <span className="album-carousel-count">
                    {selectedAlbumIndex + 1} / {openedDoors.length}
                  </span>
                </div>
                <div className="album-carousel-caption">
                  <div>
                    <span className="album-carousel-day">Día {selectedAlbumDoor.day} de diciembre</span>
                    <h3 className="font-playfair">{selectedAlbumDoor.title}</h3>
                  </div>
                  <button
                    type="button"
                    className="album-open-memory"
                    onClick={() => {
                      closeAlbum();
                      setSelectedDoor(selectedAlbumDoor);
                    }}
                  >
                    Abrir recuerdo completo
                  </button>
                </div>
                <div className="album-thumbnails" role="group" aria-label="Fotos de recuerdos abiertos">
                  {openedDoors.map((door) => (
                    <button
                      key={door.day}
                      className={`album-thumbnail ${door.day === selectedAlbumDoor.day ? "is-selected" : ""}`}
                      type="button"
                      aria-label={`Ver foto del día ${door.day}`}
                      aria-pressed={door.day === selectedAlbumDoor.day}
                      onClick={() => setAlbumDay(door.day)}
                    >
                      <SafeImage src={door.photoUrl} alt="" className="album-thumbnail-photo" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      )}

      {selectedDoor && (
        <div className="modal-backdrop" onMouseDown={closeModal}>
          <article
            aria-labelledby="memory-title"
            aria-modal="true"
            className={`memory-dialog ${selectedDoor.day === 24 ? "memory-dialog-final" : ""}`}
            role="dialog"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-hearts" aria-hidden="true">
              {MODAL_HEARTS.map((heart) => (
                <span
                  className="modal-heart"
                  key={heart.id}
                  style={{
                    left: heart.left,
                    top: heart.top,
                    fontSize: heart.size,
                    animationDelay: heart.delay,
                    animationDuration: heart.duration,
                  }}
                >
                  ♡
                </span>
              ))}
            </div>
            <div className="memory-topline">
              <span className="memory-day">Día {selectedDoor.day} de diciembre</span>
              <button className="modal-close" type="button" aria-label="Cerrar recuerdo" onClick={closeModal}>
                <X />
              </button>
            </div>
            <div className="memory-content">
              <h2 className="font-playfair memory-title" id="memory-title">{selectedDoor.title}</h2>
              <blockquote className="font-playfair memory-phrase">
                “{selectedDoor.phrase || selectedDoor.caption}”
              </blockquote>
              <figure className="memory-photo-card">
                <SafeImage
                  src={selectedDoor.photoUrl}
                  alt={`Recuerdo del día ${selectedDoor.day}: ${selectedDoor.title}`}
                  className="memory-photo"
                />
              </figure>
              <p className="memory-text">{selectedDoor.text}</p>
              <div className="memory-footer">
                <span className="font-playfair">Guardado en nuestro álbum de recuerdos</span>
                <button type="button" className="done-button" onClick={closeModal}>Listo</button>
              </div>
            </div>
          </article>
        </div>
      )}
    </main>
  );
}
