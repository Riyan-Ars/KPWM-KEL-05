/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { GeoUtils } from '../src/core/utils/geoUtils';
import { getAqiCategory, parseAirQualityJson } from '../src/features/air_quality/data/airQualityModel';
import { parseHotspotJson } from '../src/features/hotspots/data/hotspotModel';
import { RecommendationEngine } from '../src/features/recommendations/domain/recommendationEngine';
import { getWindDirectionLabel, parseWeatherJson } from '../src/features/weather/data/weatherModel';

test('GeoUtils calculates Haversine distance accurately', () => {
  // Banda Aceh (5.5483, 95.3238) to Meulaboh (4.1449, 96.1265) ~ 179.4 km
  const km = GeoUtils.calculateDistanceKm(5.5483, 95.3238, 4.1449, 96.1265);
  assert.ok(km > 170 && km < 190, `Expected ~179km, got ${km}`);
  assert.equal(GeoUtils.formatCoordinate(5.5483, 95.3238), '5.5483°N, 95.3238°E');
  assert.equal(GeoUtils.formatDistance(0.45), '450 m away');
});

test('AirQualityModel parses Open-Meteo and Gateway payloads', () => {
  const model = parseAirQualityJson({
    current: { usAqi: 124, pm2_5: 44.2, europeanAqi: 68 },
    hourlyForecast: [
      { time: '2026-12-07T10:00:00Z', usAqi: 120, pm2_5: 41.0 },
      { time: '2026-12-07T11:00:00Z', usAqi: 130, pm2_5: 46.5 },
    ],
  });
  assert.equal(model.usAqi, 124);
  assert.equal(getAqiCategory(model.usAqi), 'unhealthySensitive');
  assert.equal(model.hourlyForecast.length, 2);
});

test('HotspotModel parses confidence levels and metadata', () => {
  const hs = parseHotspotJson({
    id: 'HS-1',
    latitude: 5.6,
    longitude: 95.4,
    brightness: 334.8,
    confidence: 'high',
    frp: 14.8,
  });
  assert.equal(hs.confidence, 'high');
  assert.equal(hs.brightness, 334.8);
});

test('RecommendationEngine triggers proximity and AQI rules', () => {
  const aqi = parseAirQualityJson({ current: { usAqi: 165, pm2_5: 62.0 } });
  const nearby = [
    {
      ...parseHotspotJson({ latitude: 5.55, longitude: 95.35, confidence: 'high' }),
      distanceKm: 12.4,
    },
  ];
  const recs = RecommendationEngine.evaluate(aqi, nearby, true);
  assert.equal(recs[0].id, 'aqi_unhealthy');
  assert.ok(recs.some((r) => r.id === 'hotspot_proximity'));
});

test('WeatherModel formats wind compass labels', () => {
  const weather = parseWeatherJson({
    current: { temperature: 29.4, relativeHumidity: 74, windSpeed: 11.2, windDirection: 90 },
  });
  assert.equal(weather.temperature, 29.4);
  assert.equal(getWindDirectionLabel(weather.windDirection, true), 'T');
  assert.equal(getWindDirectionLabel(weather.windDirection, false), 'E');
});
