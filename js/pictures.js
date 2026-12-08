// Láminas para colorear (1000x750). Cada región es una ruta SVG; las últimas quedan encima.
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const oval = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const poly = (...p) => `M${p.join(' ')}Z`;

// level = dificultad (estrellas). El niño elige libremente por categoría.
export const PICTURES = [
  { name: 'un globo', cat: 'cosas', level: 1, regions: [
    oval(500, 300, 220, 260),
    poly(470, 555, 530, 555, 555, 620, 445, 620),
  ], lines: ['M500 620C440 660 560 690 500 735'] },
  { name: 'un helado', cat: 'cosas', level: 1, regions: [
    poly(360, 390, 640, 390, 500, 720),
    circle(500, 310, 150),
    circle(500, 150, 100),
  ] },
  { name: 'un pez', cat: 'animales', level: 1, regions: [
    poly(660, 375, 880, 220, 880, 530),
    oval(430, 375, 290, 200),
    circle(290, 320, 40),
  ], dots: [[285, 320, 16]], lines: ['M180 430Q230 470 290 440'] },
  { name: 'una casa', cat: 'paisajes', level: 2, regions: [
    rect(0, 620, 1000, 130),
    rect(270, 330, 460, 320),
    poly(220, 340, 500, 100, 780, 340),
    rect(440, 470, 130, 180),
    rect(310, 400, 100, 100),
    rect(600, 400, 100, 100),
    circle(880, 120, 75),
  ] },
  { name: 'una flor', cat: 'paisajes', level: 2, regions: [
    rect(480, 360, 40, 330),
    'M500 580C400 480 300 520 290 560C340 640 440 640 500 580Z',
    circle(500, 140, 105), circle(645, 245, 105), circle(590, 415, 105), circle(410, 415, 105), circle(355, 245, 105),
    circle(500, 290, 100),
  ] },
  { name: 'un coche', cat: 'vehiculos', level: 2, regions: [
    'M270 350L360 200H640L760 350Z',
    rect(120, 350, 770, 180),
    poly(385, 235, 485, 235, 485, 335, 325, 335),
    poly(520, 235, 625, 235, 700, 335, 520, 335),
    circle(290, 540, 95), circle(720, 540, 95),
    circle(290, 540, 40), circle(720, 540, 40),
    oval(855, 400, 30, 30),
  ] },
  { name: 'una mariposa', cat: 'animales', level: 3, regions: [
    'M480 340C330 60 60 90 130 300C170 420 330 400 480 370Z',
    'M520 340C670 60 940 90 870 300C830 420 670 400 520 370Z',
    'M480 390C300 380 150 500 250 620C350 720 450 560 480 440Z',
    'M520 390C700 380 850 500 750 620C650 720 550 560 520 440Z',
    circle(260, 250, 60), circle(740, 250, 60), circle(310, 530, 45), circle(690, 530, 45),
    oval(500, 390, 38, 200),
    circle(500, 170, 55),
  ], lines: ['M475 125Q430 50 390 65', 'M525 125Q570 50 610 65'], dots: [[480, 160, 9], [520, 160, 9]] },
  { name: 'un gato', cat: 'animales', level: 3, regions: [
    oval(500, 590, 210, 140),
    poly(290, 260, 300, 50, 450, 160),
    poly(710, 260, 700, 50, 550, 160),
    circle(500, 320, 220),
    poly(325, 190, 325, 100, 395, 160),
    poly(675, 190, 675, 100, 605, 160),
    oval(415, 290, 45, 55), oval(585, 290, 45, 55),
    poly(465, 375, 535, 375, 500, 420),
  ], dots: [[415, 300, 22], [585, 300, 22]], lines: ['M500 420Q470 470 430 445', 'M500 420Q530 470 570 445', 'M330 390L180 370', 'M330 420L190 450', 'M670 390L820 370', 'M670 420L810 450'] },
  { name: 'un cohete', cat: 'vehiculos', level: 4, regions: [
    rect(0, 0, 1000, 750),
    poly(400, 420, 270, 590, 400, 560), poly(600, 420, 730, 590, 600, 560),
    poly(430, 580, 570, 580, 540, 650, 500, 720, 460, 650),
    'M500 40C620 140 620 300 600 580H400C380 300 380 140 500 40Z',
    'M500 40C545 78 575 120 590 175H410C425 120 455 78 500 40Z',
    circle(500, 275, 70), circle(500, 275, 45),
    rect(400, 480, 200, 45),
    circle(170, 160, 80),
    poly(820, 90, 840, 145, 900, 148, 852, 185, 870, 242, 820, 208, 770, 242, 788, 185, 740, 148, 800, 145),
    circle(150, 180, 22), circle(205, 130, 15), circle(840, 450, 55),
  ] },
  // --- Animales ---
  { name: 'un pollito', cat: 'animales', level: 1, regions: [
    circle(500, 480, 210), circle(500, 230, 150), poly(630, 210, 740, 245, 630, 285), oval(450, 490, 100, 70),
  ], dots: [[540, 200, 18]], lines: ['M440 690V735H405', 'M560 690V735H595'] },
  // --- Paisajes ---
  { name: 'la playa', cat: 'paisajes', level: 2, regions: [
    rect(0, 0, 1000, 420), rect(0, 380, 1000, 200), rect(0, 560, 1000, 190), circle(820, 150, 90),
    poly(250, 380, 250, 150, 400, 340), poly(150, 390, 430, 390, 380, 450, 200, 450),
    circle(760, 650, 60),
  ] },
  { name: 'las montañas', cat: 'paisajes', level: 3, regions: [
    rect(0, 0, 1000, 750), circle(840, 130, 75), poly(0, 560, 280, 160, 560, 560), poly(330, 560, 660, 230, 990, 560),
    poly(210, 260, 280, 160, 350, 260, 310, 240, 280, 280, 245, 240),
    rect(0, 540, 1000, 210), oval(650, 660, 220, 55), rect(130, 530, 40, 130), circle(150, 480, 90),
  ] },
  // --- Personajes ---
  { name: 'un muñeco de nieve', cat: 'personajes', level: 1, regions: [
    circle(500, 560, 170), circle(500, 310, 125), rect(405, 90, 190, 120), rect(355, 190, 290, 35),
    poly(500, 305, 640, 340, 500, 350),
  ], dots: [[455, 275, 14], [545, 275, 14], [500, 510, 18], [500, 580, 18]], lines: ['M440 375Q500 410 560 375'] },
  { name: 'un robot', cat: 'personajes', level: 2, regions: [
    rect(235, 380, 90, 190), rect(675, 380, 90, 190), rect(380, 610, 80, 120), rect(540, 610, 80, 120),
    rect(325, 360, 350, 260), rect(360, 120, 280, 220), circle(435, 210, 40), circle(565, 210, 40),
    rect(430, 270, 140, 35), circle(500, 70, 30), circle(500, 480, 65),
  ], dots: [[435, 210, 14], [565, 210, 14]], lines: ['M500 100V120'] },
  { name: 'una princesa', cat: 'personajes', level: 3, regions: [
    oval(500, 270, 170, 190), poly(430, 380, 570, 380, 750, 720, 250, 720), circle(500, 250, 120),
    poly(400, 155, 390, 40, 455, 100, 500, 25, 545, 100, 610, 40, 600, 155),
    rect(430, 440, 140, 40), circle(400, 420, 50), circle(600, 420, 50),
  ], dots: [[460, 245, 13], [540, 245, 13]], lines: ['M455 300Q500 340 545 300'] },
  { name: 'un astronauta', cat: 'personajes', level: 4, regions: [
    rect(0, 0, 1000, 750), rect(340, 340, 320, 250), rect(250, 370, 100, 180), rect(650, 370, 100, 180),
    rect(375, 580, 100, 140), rect(525, 580, 100, 140), circle(500, 230, 160), oval(500, 235, 115, 95),
    rect(430, 430, 140, 90), circle(300, 575, 45), circle(700, 575, 45), circle(150, 150, 75), circle(850, 640, 55),
  ], dots: [[465, 225, 13], [535, 225, 13]], lines: ['M465 270Q500 295 535 270'] },
  // --- Vehículos ---
  { name: 'un barco', cat: 'vehiculos', level: 1, regions: [
    poly(180, 480, 820, 480, 710, 660, 290, 660), poly(520, 90, 520, 440, 780, 440), poly(480, 180, 480, 440, 270, 440),
  ], lines: ['M500 90V480'] },
];

export const CATEGORIES = [
  ['animales', '🐶', 'Animales'], ['paisajes', '🏞️', 'Paisajes'], ['personajes', '🧑‍🚀', 'Personajes'],
  ['vehiculos', '🚗', 'Vehículos'], ['cosas', '🎈', 'Cosas'],
];

