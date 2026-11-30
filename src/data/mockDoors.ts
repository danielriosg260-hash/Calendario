/**
 * Mock data for the Romantic Advent Calendar.
 * Each door represents a day in December (1-24).
 * Contains sample romantic content in Spanish.
 */

export type DoorStatus = "locked" | "today" | "opened";

export interface Door {
  day: number;
  title: string;
  photoUrl: string; // Unsplash or placeholder image
  extraPhotos?: string[]; // For day 24 gallery
  caption: string; // Short caption under the photo
  phrase?: string; // Frase independiente; caption is used when omitted
  text: string; // Full love letter/text
  status: DoorStatus; // locked, today, or opened
  isSpecial24: boolean; // Whether it's the special day 24
}

/**
 * Mock doors data - 24 romantic dedications for December.
 * The status will be determined by the doorsService based on the current date.
 */
export const mockDoors: Door[] = [
  {
    day: 1,
    title: "Primer suspiro",
    photoUrl: "/placeholder-1.jpg",
    caption: "El comienzo de algo hermoso",
    text: "Hoy comienza nuestra cuenta regresiva. Cada día te regalo un pedazo de mi corazón, construido con momentos que atesoraré para siempre. Eres mi hoy y mi para siempre.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 2,
    title: "Segundo latido",
    photoUrl: "/placeholder-2.jpg",
    caption: "Tu sonrisa es mi favorita",
    text: "El segundo día te dedico esta sorpresa. Tu alegría ilumina mis días nublados y tu presencia es el regalo más valioso que he recibido. Te amo con cada latido de mi ser.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 3,
    title: "Tercer regalo",
    photoUrl: "/placeholder-3.jpg",
    caption: "Memorias en construcción",
    text: "Tercer puerta, tercer motivo para sonreír. Cada día contigo es un nuevo capítulo de un cuento de hadas que espero nunca termine. Gracias por ser mi persona favorita.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 4,
    title: "Cuarto deseo",
    photoUrl: "/placeholder-4.jpg",
    caption: "Para el amor de mi vida",
    text: "Cuatro paredes no pueden contener todo mi amor por ti. Hoy y siempre, quieres ser el refugio donde encuentro paz, descanso y el hogar que siempre soñé tener junto a ti.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 5,
    title: "Quinto encuentro",
    photoUrl: "/placeholder-5.jpg",
    caption: "Contigo cada día es especial",
    text: "Cinco razones para quererte más hoy que ayer. Tu generosidad, tu paciencia, tu amor incondicional... hoy celebro tenerte a mi lado en este precioso viaje llamado vida.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 6,
    title: "Sexto latido",
    photoUrl: "/placeholder-6.jpg",
    caption: "Latidos sincronizados",
    text: "Latidos que se mezclan, almas que se reconocen. El sexto día te confirmo: eras, eres y serás mi persona elegida para caminar esta senda juntos.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 7,
    title: "Séptimo secreto",
    photoUrl: "/placeholder-7.jpg",
    caption: "Un secreto solo para nosotros",
    text: "Siete días de esperarte y siete razones para amarte más cada amanecer. Tu mirada es mi favorita, tu voz mi melodía preferida. Gracias por existir.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 8,
    title: "Octavo suspiro",
    photoUrl: "/placeholder-8.jpg",
    caption: "Aliento de amor",
    text: "Octavo día, octavo motivo para agradecer el universo por haberte puesto en mi camino. Tu amor es mi fuerza, tu sonrisa mi luz, tu corazón mi refugio seguro.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 9,
    title: "Novena promesa",
    photoUrl: "/placeholder-9.jpg",
    caption: "Promesas bajo las estrellas",
    text: "Novena puerta, novena promesa de amarte, cuidarte y valorarte cada día más. Eres mi hoy, mi mañana y mis eternos por venir.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 10,
    title: "Décimo tesoro",
    photoUrl: "/placeholder-10.jpg",
    caption: "Tesoros guardados en el corazón",
    text: "Día diez: recogí diez razones para amarte. Cada recuerdo, cada sonrisa, cada mirada... todo es un tesoro que guardo con mimo y cariño infinito.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 11,
    title: "Undécimo suspiro",
    photoUrl: "/placeholder-11.jpg",
    caption: "Aliento de tu esencia",
    text: "Undécima entrega de mi corazón a ti. Tu esencia embelesa mis sentidos y tu presencia me completa. Hoy y siempre, te elijo por encima de todo.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 12,
    title: "Duodécimo regalo",
    photoUrl: "/placeholder-12.jpg",
    caption: "Doce razones para sonreír",
    text: "Duodécima puerta abierta para ti. Doce razones por las que mi corazón late más fuerte cuando estás cerca. Eres mi mayor bendición.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 13,
    title: "Tercer decenio",
    photoUrl: "/placeholder-13.jpg",
    caption: "Trece razones de amor",
    text: "Tercer decenio de diciembre y trece razones eternas para quererte. Tu amor transforma lo ordinario en extraordinario y mis días en poesía viviente.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 14,
    title: "Catorce corazones",
    photoUrl: "/placeholder-14.jpg",
    caption: "Catorce latidos por ti",
    text: "Catorce corazones laten por ti, catorce razones para agradecer cada momento junto a ti. Eres mi presente, mi regalo más precioso.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 15,
    title: "Quince suspiros",
    photoUrl: "/placeholder-15.jpg",
    caption: "Quince motivos para ti",
    text: "Quince susurros al oído del alma: te amo. Día a día, mi amor por ti crece, se expande, se profundiza. Eres mi todo, mi fin y mi principio.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 16,
    title: "Decimoseis deseos",
    photoUrl: "/placeholder-16.jpg",
    caption: "Dieciséis sueños compartidos",
    text: "Decimoseis deseos escritos con tinta de amor. Cada uno espera cumplirse junto a ti, mi compañera de viaje, mi persona favorita en este mundo.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 17,
    title: "Diecisiete pétalos",
    photoUrl: "/placeholder-17.jpg",
    caption: "Diecisiete razones florales",
    text: "Diecisiete pétalos para ti, simbolizando diecisiete vidas que podrías haber tenido... pero elegiste ser mía. Hoy celebro nuestra historia de amor.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 18,
    title: "Dieciocho abrazos",
    photoUrl: "/placeholder-18.jpg",
    caption: "Dieciocho abrazos y contando",
    text: "Dieciocho abrazos y contando... cada uno más cálido que el anterior. Tu calor me envuelve, tu presencia me calma, tu amor me completa. Gracias por ser mi refugio.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 19,
    title: "Diecinueve miradas",
    photoUrl: "/placeholder-19.jpg",
    caption: "Diecinueve razones en la mirada",
    text: "Diecinueve razones para mirarte con admiración, gratitud y amor eterno. Tus ojos son el mapa donde encuentro mi camino, tu mirada mi destino seguro.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 20,
    title: "Veinte corazones",
    photoUrl: "/placeholder-20.jpg",
    caption: "Veinte razones para quererte",
    text: "Veinte corazones batirían por ti. Veinte razones eternas para agradecer el día en que nuestros caminos se cruzaron y comenzaron esta hermosa historia.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 21,
    title: "Veintiún secretos",
    photoUrl: "/placeholder-21.jpg",
    caption: "Veintiún susurros al oído",
    text: "Veintiún secretos compartidos solo entre tú y yo. Cada uno es un pedazo de confianza, de intimidad, de amor puro que guardo en el tesoro de nuestro relación.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 22,
    title: "Veintidós rosas",
    photoUrl: "/placeholder-22.jpg",
    caption: "Veintidós pétalos de rosa",
    text: "Veintidós razones florales para amarte. Cada rosa representa un día de este hermoso diciembre y cada pétalo un motivo para agradecerte existir en mi vida.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 23,
    title: "Veintitrés sueños",
    photoUrl: "/placeholder-23.jpg",
    caption: "Veintitrés metas compartidas",
    text: "Veintitrés sueños por cumplir, veintitrés metas por alcanzar... todos contigo. Eres mi compañero de aventuras, mi amor, mi persona favorita para compartir cada instante.",
    status: "locked" as const,
    isSpecial24: false,
  },
  {
    day: 24,
    title: "Navidad contigo",
    photoUrl: "/placeholder-24.jpg",
    extraPhotos: [
      "/placeholder-24-1.jpg",
      "/placeholder-24-2.jpg",
      "/placeholder-24-3.jpg",
    ],
    caption: "Nochebuena especial",
    text: "¡Feliz Navidad, mi amor! Hoy celebramos no solo un día, sino todo un año de amor, risas, compañeros y sueños compartidos. Este es el gran regalo: tenerte a mi lado. Te amo más allá de las estrellas y por toda la eternidad. 🎄❤️",
    status: "locked" as const,
    isSpecial24: true,
  },
];
