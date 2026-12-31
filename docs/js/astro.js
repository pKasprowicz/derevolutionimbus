/* Low-precision astronomy. Methods: standard textbook series (Meeus, "Astronomical Algorithms")
   and JPL's published approximate planetary elements (Standish & Williams, valid 1800-2050). */
(function () {
'use strict';
const A = typeof window !== 'undefined' ? (window.A = {}) : (globalThis.A = {});
const D = Math.PI / 180, TAU = Math.PI * 2;
const mod = (x, m) => ((x % m) + m) % m;
A.D = D;
A.MU_SUN = 1.32712440018e20;   // m^3/s^2
A.MU_EARTH = 3.986004418e14;
A.MU_MOON = 4.9048695e12;
A.R_EARTH = 6378.137;          // km
A.AU = 1.495978707e8;          // km
A.J2 = 1.08262668e-3;

A.jd = date => date.getTime() / 86400000 + 2440587.5;
A.date = jd => new Date((jd - 2440587.5) * 86400000);
A.obliquity = jd => 23.439291 - 0.0130042 * (jd - 2451545) / 36525;

/* Kepler's equation M = E - e sin E (radians), Newton iteration */
A.solveKepler = (M, e) => {
  M = mod(M + Math.PI, TAU) - Math.PI;
  let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
  for (let i = 0; i < 60; i++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
};
A.trueFromE = (E, e) => 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
A.meanFromTrue = (nu, e) => {
  const E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2));
  return E - e * Math.sin(E);
};
/* rotate perifocal coordinates (x,y) by argument of periapsis w, inclination i, node O (radians) */
A.orient = (x, y, i, O, w) => {
  const cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i), cO = Math.cos(O), sO = Math.sin(O);
  const x1 = x * cw - y * sw, y1 = x * sw + y * cw;
  return [x1 * cO - y1 * ci * sO, x1 * sO + y1 * ci * cO, y1 * si];
};

A.gmst = jd => mod(280.46061837 + 360.98564736629 * (jd - 2451545), 360);   // degrees

/* Sun: apparent ecliptic longitude, RA, declination (degrees), distance (au), equation of time (minutes, apparent minus mean) */
A.sun = jd => {
  const n = jd - 2451545;
  const L = mod(280.460 + 0.9856474 * n, 360);
  const g = mod(357.528 + 0.9856003 * n, 360) * D;
  const lon = mod(L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g), 360);
  const eps = A.obliquity(jd) * D;
  const ra = mod(Math.atan2(Math.cos(eps) * Math.sin(lon * D), Math.cos(lon * D)) / D, 360);
  const dec = Math.asin(Math.sin(eps) * Math.sin(lon * D)) / D;
  const R = 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);
  const eot = (mod(L - ra + 180, 360) - 180) * 4;
  return { lon, ra, dec, R, eot };
};

/* hour angle H, declination, latitude in degrees -> altitude and azimuth (from north through east) */
A.altaz = (H, dec, lat) => {
  H *= D; dec *= D; lat *= D;
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(H) * Math.sin(lat));
  return { alt: alt / D, az: mod(az / D, 360) };
};
/* half day arc in hours for a body at declination dec to stand above altitude h0; 0 = never, 12 = always */
A.halfDay = (lat, dec, h0 = -0.833) => {
  const c = (Math.sin(h0 * D) - Math.sin(lat * D) * Math.sin(dec * D)) / (Math.cos(lat * D) * Math.cos(dec * D));
  if (c >= 1) return 0;
  if (c <= -1) return 12;
  return Math.acos(c) / D / 15;
};
/* declination of the Sun for day d of the year 2027 (1 = 1 January, 12:00 UT) */
A.sunOfDay = d => A.sun(A.jd(new Date(Date.UTC(2027, 0, 1, 12))) + d - 1);

/* daily mean insolation at the top of the atmosphere, W/m^2 */
A.insolation = (lat, dec, R = 1, S0 = 1361) => {
  const p = lat * D, d = dec * D;
  const c = -Math.tan(p) * Math.tan(d);
  const H = c >= 1 ? 0 : c <= -1 ? Math.PI : Math.acos(c);
  return S0 / Math.PI / (R * R) * (H * Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.sin(H));
};

/* Moon: geocentric ecliptic longitude, latitude (degrees), distance (km). Largest periodic terms only. */
A.moon = jd => {
  const d = jd - 2451545;
  const L = 218.316 + 13.176396 * d;
  const M = (134.963 + 13.064993 * d) * D;   // anomaly
  const F = (93.272 + 13.229350 * d) * D;    // argument of latitude
  const E = (297.850 + 12.190749 * d) * D;   // elongation
  const S = (357.529 + 0.98560028 * d) * D;  // Sun's anomaly
  const lon = L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * E - M) + 0.658 * Math.sin(2 * E) + 0.214 * Math.sin(2 * M) - 0.186 * Math.sin(S) - 0.114 * Math.sin(2 * F);
  const lat = 5.128 * Math.sin(F) + 0.281 * Math.sin(M + F) + 0.278 * Math.sin(M - F) + 0.173 * Math.sin(2 * E - F);
  const dist = 385001 - 20905 * Math.cos(M) - 3699 * Math.cos(2 * E - M) - 2956 * Math.cos(2 * E) - 570 * Math.cos(2 * M);
  return { lon: mod(lon, 360), lat, dist };
};

/* name, colour, radius km, [a, e, I, L, peri, node], [rates per century] */
A.PLANETS = [
  ['Mercury', '#b9a99a', 2439.7, [0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593], [0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081]],
  ['Venus', '#f2cd8a', 6051.8, [0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255], [0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418]],
  ['Earth', '#4f9dff', 6371.0, [1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0], [0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0]],
  ['Mars', '#e8734a', 3389.5, [1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891], [0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343]],
  ['Jupiter', '#d8b48c', 69911, [5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909], [-0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106]],
  ['Saturn', '#e9d9a3', 58232, [9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448], [-0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794]],
  ['Uranus', '#9fe3e0', 25362, [19.18916464,0.04725744,0.77263783,313.23810451,170.95427630,74.01692503], [-0.00196176,-0.00004397,-0.00242939,428.48202785,0.40805281,0.04240589]],
  ['Neptune', '#6c8cff', 24622, [30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574], [0.00026291,0.00005105,0.00035372,218.45945325,-0.32241464,-0.00508664]]
];
A.elements = (k, jd) => {
  const T = (jd - 2451545) / 36525, p = A.PLANETS[k];
  const [a, e, I, L, peri, node] = p[3].map((v, i) => v + p[4][i] * T);
  return { a, e, i: I * D, O: node * D, w: (peri - node) * D, M: mod(L - peri, 360) * D };
};
/* heliocentric J2000 ecliptic position in au */
A.helio = (k, jd) => {
  const q = A.elements(k, jd);
  const E = A.solveKepler(q.M, q.e);
  return A.orient(q.a * (Math.cos(E) - q.e), q.a * Math.sqrt(1 - q.e * q.e) * Math.sin(E), q.i, q.O, q.w);
};
})();
