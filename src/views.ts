import { route } from './itinerary.ts';
import type { Point } from './masonry.ts';
export type View = {
  name: string;
  group: number;
  p: Point;
  target: Point;
  mm: number;
  subject?: number;
};
export const views: View[] = [];
export const sections = [
  'Piazza del Duomo',
  'Facciata',
  'Navata centrale',
  'Navate laterali',
  'Presbiterio',
  'Transetto',
  'Terrazze',
  'Tiburio',
  'Abside',
  'Milano',
];
let group = 0;
function frame(
  name: string,
  x: number,
  y: number,
  z: number,
  x1: number,
  y1: number,
  z1: number,
  mm = 24,
  subject?: number,
) {
  views.push({ name, p: [x, y, z], target: [x1, y1, z1], mm, group, subject });
}
frame('Piazza del Duomo', -43, 0.76, 82, 0, 22.6, 0, 22);
frame('Facciata occidentale', 0, 0.76, 92, 0, 23.6, 0, 28);
frame('Navata centrale', 0, 1.66, -11, 0, 21, -65, 18);
frame('Terrazza centrale', 0, 49.38, -64, 0, 53, 0, 24);
frame('La Madonnina', -6, 105, -78, 0, 106.98, -97.6, 47);
frame('Croce latina', 74, 114, 58, 0, 28, -61, 23);
frame('Portale maggiore', 0, 0.76, 27, 0, 7, 0, 28);
frame('Vetrate absidali', 0, 9, -132, 0, 20, -154, 14);
frame('Fianco meridionale', 46, 0.76, 62, 0, 24, -29, 25);
frame('Archi rampanti', 23, 33, -22, 18, 38, -47, 19);
group = 1;
frame('Mariae Nascenti', 0, 21, 20, 0, 24, 1, 50);
frame('Lunetta centrale', -0.6, 10, 9, 0, 10.55, 1.67, 43);
frame('Bronzo', -0.7, 2.91, 6.4, 0, 4.32, 0.12, 38);
frame('Porta settentrionale', -18.2, 1.6, 13, -15.4, 4, 1, 23);
frame('Pinnacoli gemelli', -14, 47, 19, -8, 48, 0, 24);
frame('Quadrifogli', 1.9, 32, 8, 0, 35, 0, 35);
frame('Galleria di marmo', -16, 14, 7, 7, 18, 1, 28);
frame('Contrafforte', 13, 4, 8, 9.1, 6, 2.9, 35);
frame('Cuspide nord', -42, 26, 17, -30, 31, 0, 28);
frame('Gradinata', 13, 0.76, 12, 0, 3, 1, 24);
group = 2;
frame('Soglia', 0, 1.66, 2, 0, 12, -77, 17);
frame('Prima campata', 0, 1.66, -4, 0, 35, -19, 14);
frame('Piloni', -4, 5, -9, 9.6, 16, -30, 24);
frame('Pavimento', 2, 1.66, -18, 0, 0.05, -20, 24);
frame('Capitelli', -4, 18.1, -13.4, -9.6, 20.85, -20.8, 29);
frame('Costoloni', 0, 26, -31, 0, 44, -45, 16);
frame('Volte', 0, 3, -38, 0, 45, -38.8, 18);
frame('Campata centrale', 0, 1.66, -39, 0, 8, -104, 29);
frame('Controfacciata', 0, 3, -50, 0, 13, 0, 20);
frame('Passaggio', 1, 1.66, -70, -10, 9, -91, 23);
group = 3;
frame('Navata sud', 14.4, 1.66, -5, 14.4, 12, -53, 17);
frame('Navata nord', -14.4, 1.66, -43, -14.4, 6, -5, 22);
frame('Prima vetrata', 18.1, 8.46, -6.4, 30, 9.21, -6.4, 21);
frame('Altare laterale', 20.9, 1.66, -17, 27, 3, -16, 16);
frame('Marmo di Candoglia', 12.6, 2, -22, 9.6, 3, -20.8, 50);
frame('Colonnato', -23, 2, -8, -17, 12, -42, 18);
frame('Archi trasversali', 23, 4, -28, -13, 14, -28, 17);
frame('Luce sul pavimento', 22, 1.66, -47, 12, 0.1, -52, 27);
frame('Cappelle', 22, 1.66, -64, 27, 3, -73, 23);
frame('Doppia navata', -14, 13, -67, -9, 18, -35, 29);
group = 4;
frame('Presbiterio', 0, 1.66, -94, 0, 9, -114, 17);
frame('Altare maggiore', 0, 2.78, -109, 0, 3, -112, 21);
frame('Ciborio', -4, 4, -110, 0, 6, -116, 23);
frame('Candele', 1.1, 3.15, -110, 0, 3, -111.4, 50);
frame('Organo', -7, 6.57, -112.8, 8.1, 14.25, -114.3, 15);
frame('Canne', -1.54, 13.8, -115, -8, 14, -114.6, 23);
frame('Coro ligneo', 2.56, 3.76, -118, 7.7, 4.1, -124, 24);
frame('Dietro l’altare', 0, 1.66, -131, 0, 9, -107, 22);
frame('Scurolo · studio', 0, -3.58, -118.95, 0, -2.846, -124, 14);
frame('Battistero · studio', -2.3, -2.58, 6.4, 0, -4.14, 13.23, 17);
group = 5;
frame('Crociera', 0, 2, -97.6, 0, 63, -98, 17);
frame('Transetto nord', -34, 2, -97.6, 20, 19, -97.6, 18);
frame('Transetto sud', 36, 2, -98, 0, 6, -100, 20);
frame('Finestrone', 20, 6, -97.6, 42, 19, -97.6, 15);
frame('Tiburi interni', 6, 37, -93, 0, 52, -100, 17);
frame('Sottarco', -19, 10, -96, -25, 31, -100, 21);
frame('Pilone maestro', 2, 5, -85, 9.6, 12, -88, 19);
frame('Vista laterale', -24, 7, -97, 9, 16, -107, 24);
frame('Luce orientale', 0, 23, -99, 0, 22, -150, 35);
frame('Asse maggiore', 0, 13, -103, 0, 15, 0, 24);
group = 6;
frame('Salita', -25.36, 1.66, -5.1, -25.68, 2.17, -6.39, 14);
frame('Prima terrazza', -25.9, 32.66, -54, -25, 34, -22, 21);
frame('Scala superiore', -21.2, 33.57, -6.4, -9, 47, -6.4, 19);
frame('Camminamento', 0, 49.38, -9, 0, 61, -97, 17);
frame('Lastre', 3, 49.1, -25, 0, 47.5, -34, 28);
frame('Foresta di pietra', -5, 51, -65, -13, 55, -41, 31);
frame('Guglie a sud', -10, 49, -51, 25, 52, -51, 28);
frame('Falconatura', 0, 49.38, -11, 0, 47, -1, 19);
frame('Archi a nord', -22.5, 33, -15, -21.8, 38, -51, 19);
frame('Sul transetto', 30, 49, -99, 0, 59, -97, 19);
group = 7;
frame('Guglia maggiore', 20, 61, -45, 0, 79, -97.6, 20);
frame('Corona', 0, 88, -72, 0, 83, -97.6, 25);
frame('Ottagono', 29, 58, -86, 0, 57, -97.6, 29);
frame('Contrafforti alti', -19, 73, -112, 0, 71, -97.6, 24);
frame('Rame dorato', 4, 106, -89, 0, 106.5, -97.6, 38);
frame('Profilo', -8.5, 105.8, -97.6, 0, 106.3, -97.6, 33);
frame('Aureola', -1.6, 107.8, -94.6, 0, 107.8, -97.6, 37);
frame('Croce e cielo', -29, 82, -50, 0, 96, -97, 32);
frame('Pianta del tiburio', 0, 142, -97.58, 0, 0, -97.6, 19);
frame('Dalla guglia', 2, 103, -93, 0, 17, 19, 22);
group = 8;
frame('Abside', -3, 0.76, -171.65, 0, 17.7, -155, 14.1);
frame('Trifora', 7, 18, -173, 0, 24, -155, 18);
frame('Vetrata maggiore', 0, 23.05, -146.78, 0, 24.15, -156, 15.4);
frame('Coro dall’alto', 0, 31, -136, 0, 0, -119, 25);
frame('Deambulatorio', -8, 1.66, -140, 5, 9, -152, 17);
frame('Vetrata nord', -8, 11.54, -144, -14, 12.16, -150, 30);
frame('Vetrata sud', 5, 9, -140, 14, 9, -150, 20);
frame('Guglie orientali', -34, 54, -170, 0, 44.8, -144, 28);
frame('Sacrestia · studio', 24, 2, -120, 24, 11, -133, 19);
frame('Testata nord', -60, 9, -179, 0, 32, -117, 23);
group = 9;
frame('Galleria Vittorio Emanuele II', -7, 0.76, 49, -66, 16.9, 49, 25);
frame('Portici', -56, 0.76, 84, -65, 7, 128, 23);
frame('Piazza da sud', 49, 0.76, 95, 0, 24, 0, 26);
frame('Palazzo Reale', 39, 0.76, 5, 105, 11, -32, 24);
frame('Vista da nord', -99, 42, -47, 0, 26, -65, 18);
frame('Vista da sud', 100, 63, -74, 0, 32, -78, 18);
frame('Veduta da est', -41, 108, -219, 0, 26, -90, 20);
frame('Assonometria', 119, 126, 96, 0, 24, -70, 27);
frame('Planimetria', 0, 214, -76.99, 0, 0, -77, 20);
frame('Milano', -91, 135, 170, 0, 35, -46, 35);
frame('Passaggio della Galleria', -82, 0.76, 49, -155, 16, 49, 17.5);
frame('Ottagono della Galleria', -149, 0.76, 50, -158, 32, 49, 14);
frame('Vittorio Emanuele II', -21, 0.76, 83, 0, 6.61, 107, 29);
frame('Arengario', 23, 0.76, 35, 70, 12, 49, 21);
frame('Dai portici al Duomo', -65.61, 0.76, 86.68, 0, 22, -1, 25.7);
frame('Passeggiata sul sagrato', 2.7, 0.76, 17.4, -1, 0, 12.4, 48);
group = 3;
frame('V03 · Registri inferiori', 21.4, 8.55, -25.6, 29.4, 8.55, -25.6, 19);
frame('V07 · Registri superiori', 21.4, 18.3, -64, 29.4, 18.3, -64, 16);
frame('V32 · Sant’Ambrogio', -15.2, 14.12, -73.6, -29.4, 14.12, -73.6, 14);
frame('V36 · Cimasa', -21.1, 18.5, -35.2, -29.4, 18.5, -35.2, 15);
frame('V37 · San Michele', -21.1, 10.58, -25.6, -29.4, 10.58, -25.6, 18);
group = 1;
frame('Figure sul contrafforte', 39.2, 7.64, -11.2, 32.83, 8.63, -11.2, 36);
frame('Mensola scolpita', 38.7, 14.21, -20.8, 32.9, 14.89, -20.8, 36);
frame('Il gruppo marmoreo', 38.6, 8.1, -30.4, 32.9, 8.31, -30.4, 34);
group = 0;
frame('Ritratto sul sagrato', -2.55, 0.731, 12.65, -3.81, 0.619, 12.3, 53, 0);
frame('Attesa in piazza', -29.32, 0.785, 20.76, -29.52, 0.659, 19.3, 55, 1);
group = 1;
frame('Figura in armatura', 38.5, 8.14, -40.43, 32.94, 8.62, -40.43, 37);
frame('Spada e panneggio', 39.3, 8.137, -49.6, 32.92, 8.89, -49.6, 32);
frame('Due nicchie', 39.3, 7.94, -59.2, 32.93, 8.49, -59.2, 34);
frame('Tavole e mantello', 39.9, 8.25, -68.8, 32.95, 9.27, -68.8, 30);
group = 2;
frame('Capitello della navata', -5.7, 20.6, -15.25, -9.6, 20.64, -20.8, 32);
frame('Profili del coro', 5.86, 20.43, -101.76, 9.6, 20.49, -107.2, 34);
group = 5;
frame('V14 · Santa Caterina', 33.4, 12, -112, 41.4, 12, -112, 21);
group = 3;
frame('V37 · Arcangeli', -21.1, 18.51, -25.6, -29.4, 18.51, -25.6, 23);
frame('Navata e tarsie', 15.5, 1.66, -68.7, -9.6, 9, -53, 19);
group = 2;
frame('Tarsie del Pellegrini', 0, 1.66, -6.1, 0, 0, -11.2, 26);
frame('Fiori e conchiglie', 14.4, 1.66, -34.1, 14.4, 0, -35.5, 20);
frame('Meridiana · Cancro', 16.1, 1.66, -1.35, 17.24, 0, -2.59, 30);
frame('Meridiana · Capricorno', -25.1, 1.66, -2.64, -28.2, 2.4, -2.59, 34);
group = 5;
frame('V10 · San Giacomo', 28.34, 16.3, -83.2, 41.4, 16.96, -83.2, 14);
frame('V10 · Stemmi medicei', 36.8, 17.19, -83.2, 41.4, 17.19, -83.2, 27);
frame('Portale della Sacrestia Meridionale', 10.08, 3.35, -121.6, 19.2, 5.41, -121.6, 14);
frame('Figure del sovrapporta', 15.36, 4.94, -121.6, 18.74, 5.611, -121.6, 22);
frame('Timpano di Hans von Fernach', 15.312, 6.137, -122.05, 18.721, 9.456, -121.671, 22);
frame('Sacrestia Aquilonare', -14.714, 5.42, -122.91, -18.7, 5.91, -122.91, 24);
frame('Tre medaglioni', -16.6, 4.596, -122.91, -18.5, 4.658, -122.91, 18);
frame('Deposizione', 15.71, 6.114, -121.6, 18.74, 6.53, -121.6, 24);
frame('Sculture angolari', 16.44, 4.746, -118.634, 18.42, 4.951, -119.19, 32);
group = 2;
frame('Stendardo del Rosario', -16.26, 1.34, -120.52, -19.05, 1.48, -119.19, 29);
group = 5;
frame('V10 · Martirio', 34.7, 22.62, -83.2, 41.4, 22.65, -83.2, 25);
frame('Tabernacolo della Sacrestia Aquilonare', -9.18, 8.725, -122.91, -18.63, 10.13, -122.91, 14);
group = 2;
frame('Solstitium Hiemale', -26.54, 2.202, -2.59, -28.21, 2.386, -2.59, 32);
group = 5;
frame('Monumento al Medeghino', 35.8, 2.45, -91.75, 36, 5.38, -80.74, 16);
frame('Gian Giacomo Medici', 35.56, 2.5, -85.4, 36, 3.1, -80.97, 24);
frame('Allegoria della Pace', 32.63, 1.67, -84.58, 34.07, 1.97, -81.29, 27);
frame('Allegoria della Milizia', 38.02, 1.69, -84.1, 38.04, 1.97, -81.24, 21);
frame('Fastigio del Medeghino', 35.36, 7.69, -87.04, 36, 8.35, -80.78, 19);
group = 9;
frame('Il cavallo di Ercole Rosa', -29, 13.1, 107.2, 0.6, 6.7, 107.5, 30);
frame('I leoni e il fregio', -12, 1.23, 99.5, 0, 3.2, 107.5, 33);
frame('Portici settentrionali', -22, 12.4, 139, -65, 8.3, 83, 29);
frame('Portici meridionali', -3, 12.3, 61, 62, 8.5, 105, 26);
frame('Palazzo Carminati', 16, 15, 111, -2, 10, 172, 27);
frame('Veneranda Fabbrica', -9, 10.3, -159, 1, 12.6, -178, 14);
frame('Il sagrato di Portaluppi', 0, 42, 6, 0, -1, 53, 21);
frame('L’arco della Galleria', -26, 1.65, 56, -63, 13, 49, 21);
group = 3;
frame('V07 · Registri inferiori', 21.9, 9.1, -64, 29.4, 9.1, -64, 17);
frame('V36 · Registri inferiori', -21.9, 9.1, -35.2, -29.4, 9.1, -35.2, 17);
group = 5;
frame('V15 · San Martino', 36, 18.3, -108.1, 36, 18.3, -116.2, 17);
group = 8;
frame('San Bartolomeo', 3.98, 1.65, -152.43, 3.98, 2.08, -147.94, 19);
frame('Il libro e il panneggio', 3.98, 3.01, -150.27, 3.98, 3.4, -147.94, 25);
frame('Profilo di San Bartolomeo', 1.39, 2.1, -150.41, 3.98, 2.99, -147.94, 26);
group = 9;
frame('Scale della metropolitana', 35.36, 3.4, 116.6, 41.25, -0.98, 106.3, 24);
frame('Logge di Palazzo Carminati', 8.6, 0.76, 132.3, 0, 10.57, 172.33, 21);
frame('Monumento e metropolitana', 0, 17.6, 163, 0, 4.2, 85, 17);
group = 3;
frame('Riflessi sul pilone', 26.44, 1.66, -58.94, 19.2, 4.29, -59.2, 16);
frame('Base polilobata', 23.56, 1.66, -57.92, 19.2, 0.94, -59.2, 23);
frame('V03 · Registri superiori', 21.48, 18.83, -25.6, 29.4, 18.83, -25.6, 16);
frame('V03 · Fede, speranza e carità', 22.48, 12.67, -25.6, 29.4, 12.67, -25.6, 29);

// Author the tracking shot at the route origin. Navigation keeps this
// distance and bearing through corners until the viewer takes control.
group = 0;
function follow(name: string, id: number, bearing: number, height: number) {
  const { x, z, heading } = route(id, 0);
  const angle = heading + bearing;
  frame(name, x + 3.8 * Math.sin(angle), height, z + 3.8 * Math.cos(angle), x, -0.055, z, 33, id);
}
follow('Un saluto sul sagrato', 0, -0.045, 0.35);
follow('Passeggiata sotto i portici', 1, -0.055, 0.48);
follow('Uno sguardo alle guglie', 7, 0.065, 0.35);
follow('Indicando la Madonnina', 9, -0.065, 0.21);
follow('Di profilo in piazza', 5, 1.32, 0.2);
