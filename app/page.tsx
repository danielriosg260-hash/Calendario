"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { getAllDoorsWithStatus, getSavedDoorState, updateDoorStatus } from "@/src/lib/doorsService";
import { Heart, Gift, Lock, X as LucideX, Sparkles } from "lucide-react";
import canvasConfetti from "canvas-confetti";

// Fuentes - fuera del componente (safe hoisting, no hooks)
const playfair = Playfair_Display({
  weight: ["400", "700"],
  subsets: ["latin"],
});

const plusJakarta = Plus_Jakarta_Sans({
  weight: ["300", "400", "500", "600"],
  subsets: ["latin"],
});

// Orden visual mixto de las cajitas (solo lectura, no cambia)
const VISUAL_ORDER = [14, 3, 21, 8, 1, 17, 11, 24, 5, 19, 12, 2, 16, 9, 22, 6, 13, 20, 4, 15, 10, 7, 18, 23];

// Colores pastelitos fuertes y navideños
const pastelRose1 = "#FF8FB1";
const pastelRose2 = "#F472B6";
const pastelRose3 = "#F9A8D4";
const pastelPurple1 = "#C084FC";
const pastelPurple2 = "#A78BFA";
const pastelPurple3 = "#D8B4FE";
const christmasRed = "#E11D48";
const christmasGreen = "#05692c";
const gold = "#FACC15";
const textDark = "#2D1B26";

// Estado principal - useState PRIMERO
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

// ==========================================
// GUARDIA DE HOOKS: TODOS LOS STATE DE UN SOLO VISTAZO
// ==========================================
// 1. useState - estado principal (PRIMERO)
// 2. useEffect - efectos secundarios
// 3. useMemo - valores computados
// 4. useCallback - callbacks memorizados
// 5. useRef - referencias DOM
// ==========================================

export default function Home() {
  // ── 1. useState – estado principal (el primero de todos) ──
  const [doors, setDoors] = useState<DoorWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoor, setSelectedDoor] = useState<DoorWithStatus | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showAlbum, setShowAlbum] = useState(false);
  const [dateString, setDateString] = useState("");

  // ── 2. useRef – referencias DOM (después de los useState) ──
  const refConfetti = useRef<HTMLDivElement>(null);

  // ── 3. useEffect – efeitos carregar portas ──
  useEffect(() => {
    const loadDoors = async () => {
      setLoading(true);
      try {
        const result = await getAllDoorsWithStatus();
        setDoors(result);
      } catch (err) {
        console.error("Error loading doors:", err);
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

  // Efecto para confetti do dia 24
  useEffect(() => {
    if (refConfetti.current) {
      const door24 = doors.find((d) => d.day === 24);
      if (door24 && (door24.status === "today" || door24.status === "opened")) {
        canvasConfetti({
          colors: [pastelRose1, pastelRose2, "#FFFFFF", christmasRed, gold],
          particleCount: 100,
          scalar: 1.5,
          spread: 70,
        });
      }
    }
  }, [doors]);

  // ── 4. useMemo – valores computados (después de useState y useEffect) ──
  const unlockedDoors = useMemo(() => doors.filter((d) => d.status === "opened"), [doors]);

  // ── 5. useCallback – callbacks memorizados (último hook antes del return) ──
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

  // Manejar abertura de cajita - depende de doors e refConfetti
  const handleOpenDoor = useCallback(async (day: number) => {
    const savedState = getSavedDoorState(day);

    if (savedState && savedState.status === "opened") {
      const door = doors.find((d) => d.day === day);
      if (door) {
        setSelectedDoor(door);
        setShowModal(true);
      }
      return;
    }

    const result = await updateDoorStatus(day, "opened");

    if (result.success) {
      setDoors((prev) => {
        const updated = prev.map((d) =>
          d.day === day ? { ...d, status: "opened" as const } : d
        );
        return updated;
      });

      if (day === 24 && refConfetti.current) {
        canvasConfetti({
          colors: [pastelRose1, pastelRose2, "#FFFFFF", christmasRed, gold],
          particleCount: 150,
          scalar: 1.8,
          spread: 100,
        });
      }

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
  }, [doors, refConfetti]);

  // ==========================================
  // FIN DE TODOS LOS HOOKS
  // ==========================================
  // A partir de aquí SÍ puede haber return condicional
  // ==========================================

  // if (loading) return (...); va AQUÍ, después de TODOs los hooks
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

  // ==========================================
  // RENDER PRINCIPAL - YA SIN MÁS HOOKS ARRIBA
  // ==========================================

  // Grid de 3 cajitas por línea en desktop, 2 en sm, 1 en móviles
  // grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6
  const colsClass = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6";

  // Helper para determinar clase de cajita
  const getCajitaClass = (door: DoorWithStatus) => {
    if (door.isSpecial24) return "cajita navideña-grande";
    if (door.isToday) return "cajita hoy";
    if (door.status === "locked") return "cajita bloqueada";
    return "cajita abierta";
  };

  const getLazoClass = (door: DoorWithStatus) => {
    if (door.isSpecial24) return "lazo navideño";
    if (door.isToday) return "lazo-resplandeciente";
    return "lazo-normal";
  };

  const getColorTapa = (door: DoorWithStatus) => {
    if (door.isSpecial24) return pastelPurple1;
    if (door.isToday) return pastelRose1;
    if (door.status === "locked") return "#EDF2F4";
    return "#FFFFFF";
  };

  const getColorNumero = (door: DoorWithStatus) => {
    if (door.isToday) return pastelRose1;
    if (door.isSpecial24) return gold;
    if (door.status === "locked") return pastelPurple2;
    return pastelPurple1;
  };

  // Renderizar número del día
  const renderNumero = (day: number, color: string) => {
    return (
      <span className="font-playfair text-3xl font-bold text-[color] block mb-1">
        {day}
      </span>
    );
  };

  // Renderizar lazo
  const renderLazo = (door: DoorWithStatus) => {
    const lazoClass = getLazoClass(door);
    return <div className={lazoClass} />; // Se posiciona via CSS absolute
  };

  // Renderizar tapa de cajita
  const renderTapa = (door: DoorWithStatus) => {
    const color = getColorTapa(door);
    return (
      <div
        className="absolute top-0 left-0 right-0 h-24"
        style={{ background: color }}
      />
    );
  };

  // Renderizar cajita individual - SIN useCallback, función regular
  const renderCajita = (door: DoorWithStatus, visualIndex: number) => {
      const isToday = door.isToday;
      const isSpecial24 = door.isSpecial24;
      const isLocked = door.status === "locked";
      const sizeClass = door.day === 24 ? "cajita-grande" : "cajita-normal";

      const numeroColor = getColorNumero(door);

      // URL de la foto
      const photoUrl = door.photoUrl || placeholderImages[door.day] || "/placeholder.jpg";
      const photoOpacity = isToday ? 1 : 0.8;

      return (
        <div
          key={door.day}
          className={`cajita ${sizeClass} transition-all duration-300 ease-out ${isToday ? "border-pastelRose1" : ""} ${isSpecial24 ? "border-gold" : ""}`}
          style={{ margin: "4px" }}
        >
          <div className="relative w-full h-[260px] overflow-hidden rounded-2xl">
            {/* Tapa de la cajita */}
            {renderTapa(door)}

            {/* Lazo encima de la cajita */}
            {renderLazo(door)}

            {/* Contenedor de foto y número */}
            <div className="relative h-full flex flex-col">
              {/* Foto */}
              <img
                src={photoUrl}
                alt={`Día ${door.day} - ${door.title}`}
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
                style={{ opacity: photoOpacity }}
              />

              {/* Número del día - grande y visible encima de la foto */}
              <div className="absolute top-3 left-1/2 -translate-x-1/2">
                {renderNumero(door.day, numeroColor)}
              </div>
            </div>

            {/* Contenido interior - solo si no está bloqueado */}
            {isLocked ? (
              <div className="absolute inset-0 flex items-center justify-center px-6 py-8 text-center">
                <div>
                  <Lock className="w-8 h-8 mx-auto mb-3 text-pastelRose1" />
                  <h3 className="font-playfair text-xl text-pastelRose1 mb-2">
                    Se abre el {door.day} de diciembre
                  </h3>
                  <p className="text-pastelRose1 text-sm">
                    Todavía es pronto... cada cosa a su tiempo
                  </p>
                </div>
              </div>
            ) : (
              <div className="relative p-4 flex flex-col flex-1">
                {/* Decoración sutil */}
                <div className="absolute top-2 right-2 w-6 h-6 rounded-full pastelRose1 opacity-20" />

                {/* Estado actual */}
                {isToday ? (
                  <div>
                    <Sparkles className="w-6 h-6 mx-auto mb-3 text-pastelRose1" />
                    <h3 className="font-playfair text-xl text-pastelRose1 mb-2">
                      ¡Hoy es tu día! 💝
                    </h3>
                    <p className="text-pastelRose1 text-sm">
                      Tocala y descubre tu sorpresa
                    </p>
                  </div>
                ) : (
                  <div>
                    <Gift className="w-6 h-6 mx-auto mb-3 text-gold" />
                    <h3 className="font-playfair text-xl text-pastelRose1 mb-2">
                      ¡Desbloqueada! 💖
                    </h3>
                    <p className="text-pastelRose1 text-sm">
                      Vuelve a abrirla las veces que quieras
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      );
    },
  );

  // Efecto para actualizar grid al cambiar tamaño de ventana
  useEffect(() => {
    const handleResize = () => {
      setDoors((prev) => [...prev]);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // ==========================================
  // RETURN PRINCIPAL - YA SIN MÁS HOOKS ARRIBA
  // ==========================================

  return (
    <div className="min-h-screen bg-gradient-warm relative">
      {/* Fondo con corazones flotantes - capa fija, sin interacción */}
      <div className="absolute inset-0 pointer-events-none select-none z-0">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2">
          <div className="absolute w-4 h-4 rounded-full pastelRose1 opacity-20 bottom-0" />
          <div className="absolute w-4 h-4 rounded-full pastelPurple1 opacity-20 bottom-0" />
          <div className="absolute w-4 h-4 rounded-full christmasGreen opacity-20 bottom-0" />
        </div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="flake bg-pastelRose1 absolute bottom-0 w-4 h-4 rounded-full" />
          <div className="flake bg-christmasGreen absolute bottom-0 w-4 h-4 rounded-full" />
          <div className="flake bg-gold absolute bottom-0 w-4 h-4 rounded-full" />
        </div>
      </div>

      {/* Encabezado romántico */}
      <header className="py-6 px-4 max-w-7xl mx-auto text-center border-b border-pastelRose1/20">
        <h1 className="font-playfair text-3xl sm:text-4xl font-bold pastelRose1 tracking-tight">
          Mi querida Juliana
        </h1>
        <p className="mt-4 text-lg pastelPurple1">
          "24 días, 24 recuerdos nuestros y un pedacito de mi corazón"
        </p>
      </header>

      {/* Información de fecha actual */}
      <div className="py-2 px-4 max-w-7xl mx-auto text-center">
        <p className="text-sm pastelPurple1">{dateString}</p>
      </div>

      {/* Grid de cajitas con 3 columnas en desktop */}
      <main className="py-4 px-4 max-w-7xl mx-auto">
        <div className={colsClass}>
          {doors.map((door) => {
            const visualIndex = VISUAL_ORDER.indexOf(door.day);
            const idx = visualIndex !== -1 ? visualIndex : doors.indexOf(door);
            return renderCajita(door, idx);
          })}
        </div>
      </main>

      {/* Modal de vista del regalo / tarjeta amplia */}
      {selectedDoor && showModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          style={{ maxHeight: "90vh" }}
        >
          <div className="bg-white w-full max-w-2xl md:max-w-3xl mx-6 md:mx-8 rounded-2xl shadow-2xl overflow-hidden transform overflow-y-auto transition-all duration-300" style={{ maxHeight: "90vh" }} onClick={handleCloseModal}>
            <div className="fixed inset-0 z-40" onClick={handleCloseModal} />
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 text-pastelRose1 text-2xl font-display"
            >
              <LucideX className="w-5 h-5" />
            </button>
            <div className="p-5 space-y-4">
              {selectedDoor.isSpecial24 && (
                <div className="p-4 mb-4 rounded-t-2xl bg-pastelPurple1">
                  <p className="font-playfair text-sm font-bold text-gold">
                    {selectedDoor.caption}
                  </p>
                </div>
              )}
              <img
                src={selectedDoor.photoUrl}
                alt={`Día ${selectedDoor.day} - ${selectedDoor.title}`}
                className="w-full h-64 sm:h-80 md:h-[300px] object-cover rounded-md mb-4"
                style={{ objectFit: "cover" }}
              />
              <h3 className="font-playfair text-2xl font-bold pastelRose1 mb-2">
                {selectedDoor.title}
              </h3>
              <p className="pastelRose1 text-caption mb-2">
                Día {selectedDoor.day} de diciembre
              </p>
              <p className="font-light leading-relaxed break-words space-y-2" style={{ maxHeight: "none", overflow: "visible" }}>
                {selectedDoor.text}
              </p>
              <div className="pt-4 border-t border-pastelRose1/20 text-right">
                <button
                  onClick={handleCloseModal}
                  className="font-playfair pastelRose1 py-2 px-4 rounded-full transition-colors text-sm"
                >
                  Listo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confetti container para dia 24 */}
      {doors.some((d) => d.day === 24 && (d.status === "today" || d.status === "opened")) && (
        <div
          ref={refConfetti}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
        />
      )}

      {/* Footer romántico */}
      <footer className="py-4 px-4 max-w-7xl mx-auto border-t border-pastelRose1/20">
        <p className="text-center pastelRose1">
          Con amor, siempre tuyo
        </p>
      </footer>
    </div>
  );
}