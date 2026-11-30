"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { getAllDoorsWithStatus, getSavedDoorState, updateDoorStatus } from "@/src/lib/doorsService";
import { Heart, Gift, Lock, X as LucideX, Sparkles } from "lucide-react";
import canvasConfetti from "canvas-confetti";

// Fuentes
const playfair = Playfair_Display({
  weight: ["400", "700"],
  subsets: ["latin"],
});

const plusJakarta = Plus_Jakarta_Sans({
  weight: ["300", "400", "500", "600"],
  subsets: ["latin"],
});

// Orden visual mixto de las cajitas: [14, 3, 21, 8, 1, 17, 11, 24, 5, 19, 12, 2, 16, 9, 22, 6, 13, 20, 4, 15, 10, 7, 18, 23]
const VISUAL_ORDER = [14, 3, 21, 8, 1, 17, 11, 24, 5, 19, 12, 2, 16, 9, 22, 6, 13, 20, 4, 15, 10, 7, 18, 23];

// Rutas de placeholder para imágenes
const placeholderImages: Record<number, string> = {
  1: "/placeholder-1.jpg",
  2: "/placeholder-2.jpg",
  3: "/placeholder-3.jpg",
  4: "/placeholder-4.jpg",
  5: "/placeholder-5.jpg",
  6: "/placeholder-6.jpg",
  7: "/placeholder-7.jpg",
  8: "/placeholder-8.jpg",
  9: "/placeholder-9.jpg",
  10: "/placeholder-10.jpg",
  11: "/placeholder-11.jpg",
  12: "/placeholder-12.jpg",
  13: "/placeholder-13.jpg",
  14: "/placeholder-14.jpg",
  15: "/placeholder-15.jpg",
  16: "/placeholder-16.jpg",
  17: "/placeholder-17.jpg",
  18: "/placeholder-18.jpg",
  19: "/placeholder-19.jpg",
  20: "/placeholder-20.jpg",
  21: "/placeholder-21.jpg",
  22: "/placeholder-22.jpg",
  23: "/placeholder-23.jpg",
  24: "/placeholder-24.jpg",
};

// Extra photos para el día 24
const special24ExtraPhotos = [
  "/placeholder-24-1.jpg",
  "/placeholder-24-2.jpg",
  "/placeholder-24-3.jpg",
];

interface DoorWithStatus {
  day: number;
  title: string;
  photoUrl: string;
  extraPhotos?: string[];
  caption: string;
  text: string;
  status: "locked" | "today" | "opened";
  isToday: boolean;
  isSpecial24: boolean;
}

export default function Home() {
  const [doors, setDoors] = useState<DoorWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoor, setSelectedDoor] = useState<DoorWithStatus | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showAlbum, setShowAlbum] = useState(false);
  const refConfetti = useRef<HTMLDivElement>(null);

  // Helper functions for class names - these are pure functions, no hooks
  const getTapaClass = (isToday: boolean, isSpecial24: boolean) =>
    isToday ? "tapa-hoy" : isSpecial24 ? "tapa-especial" : "tapa-normal";
  const getLazoClass = (isToday: boolean, isSpecial24: boolean) =>
    isToday ? "lazo-resplandeciente" : isSpecial24 ? "lazo-festivo" : "lazo-normal";
  const getIndicadorClass = (isToday: boolean, isSpecial24: boolean) =>
    isToday ? "indicador-hoy" : isSpecial24 ? "indicador-especial" : "indicador-normal";

  // Obtener todas las puertas con estado
  useEffect(() => {
    const loadDoors = async () => {
      setLoading(true);
      try {
        const result = await getAllDoorsWithStatus();
        setDoors(result);
      } catch (err) {
        console.error("Error loading doors:", err);
        // Fallback a datos mock
        const { mockDoors } = await import("@/src/data/mockDoors");
        setDoors(
          mockDoors.map((d: any) => ({
            ...d,
            status: "locked",
            isToday: false,
            isSpecial24: d.day === 24,
            extraPhotos: d.day === 24 ? special24ExtraPhotos : undefined,
          }))
        );
      } finally {
        setLoading(false);
      }
    };

    loadDoors();
  }, []);

  // Efecto para confetti del día 24
  useEffect(() => {
    if (refConfetti.current) {
      const door24 = doors.find((d) => d.day === 24);
      if (door24 && (door24.status === "today" || door24.status === "opened")) {
        canvasConfetti({
          colors: ["#D4AF37", "#D46A84", "#FFFFFF", "#FF6B6B", "#FBE6EC"],
          particleCount: 100,
          scalar: 1.5,
          spread: 70,
        });
      }
    }
  }, [doors]);

  // Si no hay puertas cargadas aún, mostrar estado loading
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-warm flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full border-4 border-rose-200 border-t-transparent w-12 h-12 mb-4"></div>
          <p className="text-accent-rose text-lg">Cargando sorpresas románticas...</p>
        </div>
      </div>
    );
  }

  // Botón "Nuestros recuerdos" - ver álbum de cajitas desbloqueadas
  const unlockedDoors = doors.filter((d) => d.status === "opened");

  const handleOpenModal = useCallback((door: DoorWithStatus) => {
    setSelectedDoor(door);
    setShowModal(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setSelectedDoor(null);
  }, []);

  const handleShowAlbum = useCallback(() => {
    setShowAlbum(true);
  }, []);

  const handleCloseAlbum = useCallback(() => {
    setShowAlbum(false);
  }, []);

  // Manejar apertura de cajita
  const handleOpenDoor = useCallback(async (day: number) => {
    // Verificar si hay guardado en localStorage
    const savedState = getSavedDoorState(day);

    if (savedState && savedState.status === "opened") {
      // Ya estaba abierta, mostrarla nuevamente
      const door = doors.find((d) => d.day === day);
      if (door) {
        setSelectedDoor(door);
        setShowModal(true);
      }
      return;
    }

    // Actualizar estado en servicio (Supabase o localStorage)
    const result = await updateDoorStatus(day, "opened");

    if (result.success) {
      // Recargar datos para actualizar UI
      const updatedDoors = doors.map((d) =>
        d.day === day ? { ...d, status: "opened" as const } : d
      );
      setDoors(updatedDoors);

      // Si es el día 24, lanzar confetti
      if (day === 24 && refConfetti.current) {
        canvasConfetti({
          colors: ["#D4AF37", "#D46A84", "#FFFFFF", "#FF6B6B", "#FBE6EC"],
          particleCount: 150,
          scalar: 1.8,
          spread: 100,
        });
      }

      // Abrir modal después de un pequeño delay
      setTimeout(() => {
        const door = doors.find((d) => d.day === day);
        if (door) {
          setSelectedDoor(door);
          setShowModal(true);
        }
      }, 300);
    } else {
      console.error("Error al abrir cajita:", result.error);
    }
  }, [doors]);

  // Renderizar cajita de regalo
  const renderCajita = useCallback(
    (door: DoorWithStatus, visualIndex: number) => {
      const isToday = door.isToday;
      const isSpecial24 = door.isSpecial24;

      // Determinar columnas basándose en ancho de pantalla
      const isMobile = window.innerWidth < 768;
      const colsMobile = 3;
      const colsDesktop = isMobile ? 2 : 4;

      const gridCols = isMobile ? colsMobile : colsDesktop;
      const itemWidth = `calc(100% / ${gridCols} - 16px)`;

      // Clase de vibración para cajitas bloqueadas
      const vibrationClass = door.status === "locked" ? "animate-vibration" : "";

      // Tamaño especial para el día 24
      const sizeClass = door.day === 24 ? "cajita-grande" : "cajita-normal";

      // URL de la foto - usar placeholder si no hay foto
      const photoUrl = door.photoUrl || placeholderImages[door.day] || "/placeholder.jpg";
      const photoOpacity = isToday ? 1 : 0.8;

      const numeroClass = isToday ? "text-accent-gold" : "text-accent-burgundy";

      return (
        <div
          key={door.day}
          className={`cajita ${sizeClass} ${vibrationClass} transition-all duration-300 ease-out ${isToday ? "border-gold-double" : ""}`}
          style={{ width: itemWidth, margin: "8px" }}
        >
          {/* Número de la cajita */}
          <div className="numero-cajita">
            <span className={numeroClass}>
              {door.day}
            </span>
          </div>

          {/* Contenido de la cajita */}
          <div className="contenido-cajita p-4">
            {/* Tapa de la cajita */}
            <div className={"tapa-cajita " + getTapaClass(isToday, isSpecial24)}></div>

            {/* Lazo / listón */}
            <div className={"lazo " + getLazoClass(isToday, isSpecial24)}></div>

            {/* Contenido interno */}
            {door.status === "locked" ? (
              // Cajita bloqueada - futura
              <div className="con-bloqueo p-3 text-center">
                <Lock
                  className="w-4 h-4 mx-auto mb-2 text-rose-300 opacity-60"
                />
                <p className="text-xs text-rose-400 opacity-80">
                  Se abre el {door.day} de diciembre
                </p>
                <p className="text-caption text-rose-300 opacity-70 mt-1">
                  Todavía es pronto... cada cosa a su tiempo
                </p>
              </div>
            ) : door.status === "today" ? (
              // Cajita disponible hoy - resalta con brillo
              <div className="con-disponible p-3 text-center">
                <Sparkles
                  className="w-4 h-4 mx-auto mb-2 text-gold animate-pulse-slow"
                />
                <p className="text-accent-gold font-medium mb-1">
                  ¡Hoy es tu día! 💝
                </p>
                <p className="text-caption text-accent-rose">
                  Tocala y descubre tu sorpresa
                </p>
              </div>
            ) : (
              // Cajita ya desbloqueada
              <div className="con-desbloqueada p-3 text-center">
                {/* Sello de corazón/listón abierto */}
                <div className="sello-corazon">
                  <Heart
                    className="w-3 h-3 text-red-500"
                  />
                </div>
                <p className="text-caption text-rose-500 mt-1">
                  ¡Desbloqueada! 💖
                </p>
                <p className="text-xs text-rose-400">
                  Vuelve a abrirla las veces que quieras
                </p>
              </div>
            )}

            {/* Foto de la pareja (solo si está abierta o hoy) */}
            {door.status !== "locked" && (
              <div className="foto-cajita rounded-md overflow-hidden mt-3" style={{ background: "#FFE8F0" }}>
                <img
                  src={photoUrl}
                  alt={`Día ${door.day} - ${door.title}`}
                  className="w-full h-40 object-cover transition-opacity duration-300"
                  style={{ opacity: photoOpacity }}
                />
              </div>
            )}
          </div>

          {/* Tooltip/indicador pequeño */}
          <div className={"indicador " + getIndicadorClass(isToday, isSpecial24)}>
            {door.day}
          </div>
        </div>
      );
    },
    [doors]
  );

  // Efecto para actualizar grid al cambiar tamaño de ventana
  useEffect(() => {
    const handleResize = () => {
      setDoors((prev) => [...prev]); // Force re-render
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-warm">
      {/* Encabezado romántico */}
      <header className="py-6 px-4 max-w-7xl mx-auto text-center">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-accent-burgundy tracking-tight">
          Mi querida Juliana
        </h1>
        <p className="mt-2 text-lg text-accent-rose font-light">
          "24 días, 24 recuerdos nuestros y un pedacito de mi corazón"
        </p>
      </header>

      {/* Información de fecha actual */}
      <div className="py-4 px-4 max-w-7xl mx-auto text-center">
        <p className="text-sm text-accent-burgundy">
          {new Date().toLocaleDateString("es-CO", {
            timeZone: "America/Bogota",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          })}
        </p>
      </div>

      {/* Grid de cajitas */}
      <main className="py-6 px-4 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {doors.map((door) => {
            // Encontrar el índice visual para este door
            const visualIndex = VISUAL_ORDER.indexOf(door.day);
            const idx = visualIndex !== -1 ? visualIndex : doors.indexOf(door);

            return renderCajita(door, idx);
          })}
        </div>
      </main>

      {/* Modal de vista del regalo */}
      {selectedDoor && showModal && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center"
        >
          <div
            className="bg-card-ivory rounded-xl w-full max-w-2xl mx-4 md:max-w-5xl transform scale-95 opacity-0 transition-all duration-300"
            onClick={handleCloseModal}
          >
            {/* Cerrar al hacer clic fuera */}
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 text-accent-rose hover:text-accent-rose-500 transition-colors"
            >
              <LucideX className="w-6 h-6" />
            </button>

            <div className="p-6">
              {/* Foto de ambos */}
              <div className="mb-6">
                <div
                  className="frame-polaroid rounded-md overflow-hidden border-2 border-accent-rose"
                >
                  <img
                    src={selectedDoor.photoUrl}
                    alt={`Día ${selectedDoor.day} - ${selectedDoor.title}`}
                    className="w-full h-64 object-cover transition-opacity duration-300"
                    style={{ opacity: "1" }}
                  />
                </div>
                {selectedDoor.isSpecial24 && (
                  <p className="mt-2 text-caption text-accent-rose">
                    {selectedDoor.caption}
                  </p>
                )}
              </div>

              {/* Texto / Carta */}
              <div>
                <h3 className="font-display text-xl font-bold text-accent-burgundy mb-2">
                  {selectedDoor.title}
                </h3>
                <p className="text-caption text-accent-rose mb-3">
                  Día {selectedDoor.day} de diciembre
                </p>
                <p
                  className="text-body font-light leading-relaxed space-y-3"
                  style={{ maxHeight: "none", overflow: "visible" }}
                >
                  {selectedDoor.text}
                </p>
              </div>
            </div>

            {/* Botón de cerrar */}
            <div className="mt-6 pt-6 border-t border-accent-rose text-center">
              <button
                onClick={handleCloseModal}
                className="font-display text-accent-gold py-2 px-6 rounded-full transition-colors hover:bg-gold-100"
              >
                Cerrar ❤️
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confetti container para día 24 */}
      {doors.some((d) => d.day === 24 && (d.status === "today" || d.status === "opened")) && (
        <div
          ref={refConfetti}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
        />
      )}

      {/* Álbum de recuerdos - botón en cabecera */}
      {unlockedDoors.length > 0 && (
        <div className="py-8 px-4 max-w-7xl mx-auto text-center">
          <button
            onClick={handleShowAlbum}
            className="font-display text-accent-gold text-lg py-3 px-8 rounded-full transition-colors hover:bg-gold-100 mb-4 inline-block"
          >
            Nuestros recuerdos ({unlockedDoors.length})
          </button>

          {/* Modal álbum */}
          {showAlbum && (
            <div
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
              <div
                className="bg-card-ivory w-full max-w-2xl mx-4 rounded-xl max-h-[90vh] overflow-y-auto transform opacity-0 transition-all duration-300"
              >
                <button
                  onClick={handleCloseAlbum}
                  className="absolute top-4 right-4 text-accent-rose hover:text-accent-rose-500 transition-colors"
                >
                  <LucideX className="w-6 h-6" />
                </button>

                <div className="h-64 border-b border-accent-rose"></div>

                <div className="p-6 space-y-4">
                  <h4 className="font-display text-accent-burgundy text-xl mb-4">
                    Nuestros recuerdos desbloqueados
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    {unlockedDoors.map((door) => (
                      <div
                        key={door.day}
                        className="p-3 rounded-md border-border-rose hover:border-gold transition-colors cursor-pointer"
                        onClick={() => handleOpenModal(door)}
                      >
                        <div className="numero-picto font-display font-bold text-gold text-sm">{door.day}</div>
                        <p className="text-caption text-accent-rose mt-1 line-clamp-1">
                          {door.title}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-accent-rose text-center">
                  <button
                    onClick={handleCloseAlbum}
                    className="font-display text-accent-gold py-2 px-6 rounded-full transition-colors"
                  >
                    Listo
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer romántico */}
      <footer className="py-8 px-4 max-w-7xl mx-auto border-t border-rose-100">
        <p className="text-center text-caption text-accent-burgundy">
          Con amor, siempre tuyo
        </p>
      </footer>
    </div>
  );
}