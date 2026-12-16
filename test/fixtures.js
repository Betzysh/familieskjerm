// Testdata i samme format som MET og NOAA (bygget fra dokumentasjonen).
function forecast(start = new Date(), symbols = ['lightsnow', 'snow', 'snow', 'cloudy', 'fair_night', 'clearsky_night', 'cloudy', 'cloudy']) {
  const t0 = new Date(start); t0.setUTCMinutes(0, 0, 0);
  const ts = symbols.map((sym, i) => ({
    time: new Date(t0.getTime() + i * 3600000).toISOString().replace('.000', ''),
    data: {
      instant: { details: { air_temperature: -2.4 + i * 0.3, wind_speed: 3.1 } },
      next_1_hours: { summary: { symbol_code: sym }, details: { precipitation_amount: /snow|rain|sleet/.test(sym) ? 0.4 + i * 0.3 : 0 } },
      next_6_hours: { summary: { symbol_code: 'snow' }, details: { precipitation_amount: 2 } },
    },
  }));
  ts.push({ time: new Date(t0.getTime() + 12 * 3600000).toISOString(), data: { instant: { details: { air_temperature: 1 } }, next_6_hours: { summary: { symbol_code: 'rain' }, details: {} } } });
  return { type: 'Feature', properties: { meta: { updated_at: t0.toISOString(), units: {} }, timeseries: ts } };
}
const sun = { type: 'Feature', properties: { body: 'Sun', sunrise: { azimuth: 140.12, time: '2026-12-15T09:16+01:00' }, sunset: { azimuth: 219.87, time: '2026-12-15T15:29+01:00' } } };
const moon = { type: 'Feature', properties: { body: 'Moon', moonrise: { time: '2026-12-15T11:02+01:00' }, moonset: { time: '2026-12-15T21:40+01:00' }, moonphase: { value: 75.2 } } };
function kp(start = new Date(), values = [2.33, 5.67, 6.0, 3.0, 2.0]) {
  const t0 = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate(), Math.floor(start.getUTCHours() / 3) * 3);
  return values.map((v, i) => ({ time_tag: new Date(t0 + i * 3 * 3600000).toISOString().slice(0, 19), kp: v, observed: i ? 'predicted' : 'estimated', noaa_scale: null }));
}
module.exports = { forecast, sun, moon, kp };
