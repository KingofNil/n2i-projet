// Météo et alertes au point demandé (v2).
// propriétaire : Arthur P., rôle R5 (tâche R5-08) — seul R5 modifie ce fichier.
//
// Chaque fonction reçoit ({ lat, lon }, ctx) et renvoie [code HTTP, réponse].
// ctx = { lireEtat(nom), remplacer(nom, valeur), sauver(nom), haversine(lat1, lon1, lat2, lon2), externe: { appel, pays } }

'use strict';

const ORAGES = new Set([95, 96, 99]);

function resumeWmo(code) {
  if (code === 0) return 'Dégagé';
  if (code >= 1 && code <= 3) return 'Nuageux';
  if (code === 45 || code === 48) return 'Brouillard';
  if (code >= 51 && code <= 67) return 'Pluie';
  if (code >= 71 && code <= 77) return 'Neige';
  if (code >= 80 && code <= 82) return 'Averses';
  if (code === 85 || code === 86) return 'Averses de neige';
  if (ORAGES.has(code)) return 'Orage';
  return 'Variable';
}

function heureHHMM(iso) {
  return typeof iso === 'string' && iso.length >= 16 ? iso.slice(11, 16) : '--:--';
}

function formaterLieu(p, la, lo) {
  const coords = `${la.toFixed(2)}, ${lo.toFixed(2)}`;
  if (p === null) return 'En mer';
  if (p && p.nom) return `${p.nom} · ${coords}`;
  return coords;
}

exports.meteo = async function meteo({ lat, lon }, ctx) {
  const la = Math.round(lat * 100) / 100;
  const lo = Math.round(lon * 100) / 100;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}`
    + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,uv_index,weather_code'
    + '&hourly=temperature_2m,apparent_temperature,weather_code'
    + '&daily=temperature_2m_min,temperature_2m_max,apparent_temperature_max,apparent_temperature_min,uv_index_max,wind_gusts_10m_max,precipitation_sum,precipitation_probability_max,weather_code,sunrise,sunset'
    + '&forecast_days=5&forecast_hours=24&timezone=auto';

  try {
    const [d, p] = await Promise.all([
      ctx.externe.appel(url, { ttl_s: 900 }),
      ctx.externe.pays(lat, lon).catch(() => undefined),
    ]);
    const cur = d.current;
    const h = d.hourly;
    const j = d.daily;

    const heures = [];
    for (let i = 0; i < (h.time ? h.time.length : 0) && heures.length < 6; i += 3) {
      heures.push({
        heure: heureHHMM(h.time[i]),
        temperature_c: Math.round(h.temperature_2m[i]),
        ressenti_c: Math.round(h.apparent_temperature[i]),
        resume: resumeWmo(h.weather_code[i]),
      });
    }

    const jours = [];
    const nbJours = Math.min(5, j.time ? j.time.length : 0);
    for (let i = 0; i < nbJours; i++) {
      const code = j.weather_code[i];
      jours.push({
        date: j.time[i],
        min_c: Math.round(j.temperature_2m_min[i]),
        max_c: Math.round(j.temperature_2m_max[i]),
        ressenti_max_c: Math.round(j.apparent_temperature_max[i]),
        ressenti_min_c: Math.round(j.apparent_temperature_min[i]),
        uv_max: Math.round(j.uv_index_max[i] ?? 0),
        rafales_max_kmh: Math.round(j.wind_gusts_10m_max[i] ?? 0),
        pluie_mm: Math.round((j.precipitation_sum[i] ?? 0) * 10) / 10,
        code,
        resume: resumeWmo(code),
        risque_orage_pct: ORAGES.has(code) ? Math.round(j.precipitation_probability_max[i] ?? 0) : 0,
      });
    }

    return [200, {
      lieu: formaterLieu(p, la, lo),
      mis_a_jour: new Date().toISOString(),
      source: 'open-meteo',
      actuel: {
        temperature_c: Math.round(cur.temperature_2m),
        ressenti_c: Math.round(cur.apparent_temperature),
        humidite_pct: Math.round(cur.relative_humidity_2m),
        vent_kmh: Math.round(cur.wind_speed_10m),
        rafales_kmh: Math.round(cur.wind_gusts_10m),
        uv: Math.round(cur.uv_index ?? 0),
        code: cur.weather_code,
        resume: resumeWmo(cur.weather_code),
      },
      soleil: {
        lever: heureHHMM(j.sunrise && j.sunrise[0]),
        coucher: heureHHMM(j.sunset && j.sunset[0]),
      },
      heures,
      jours,
    }];
  } catch {
    return [200, { ...ctx.lireEtat('meteo'), source: 'mock' }];
  }
};

exports.alertes = async function alertes({ lat, lon }, ctx) {
  return [200, { ...ctx.lireEtat('alertes'), source: 'mock' }];
};
