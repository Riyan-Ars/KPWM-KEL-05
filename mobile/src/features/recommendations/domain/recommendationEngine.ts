import { AirQualityModel } from '../../air_quality/data/airQualityModel';
import { HotspotModel } from '../../hotspots/data/hotspotModel';
import { RecommendationModel } from './recommendationModel';

export const RecommendationEngine = {
  evaluate(
    airQuality: AirQualityModel,
    nearbyHotspots: readonly HotspotModel[],
    isId = true,
  ): RecommendationModel[] {
    const list: RecommendationModel[] = [];

    if (airQuality.usAqi > 200) {
      list.push({
        id: 'aqi_extreme',
        title: isId
          ? 'Hindari Seluruh Aktivitas di Luar Ruangan'
          : 'Avoid All Outdoor Exertion',
        description: isId
          ? 'Kualitas udara berada pada tingkat sangat berbahaya. Tutup rapat pintu dan jendela, serta nyalakan penyaring udara dalam ruangan.'
          : 'Air quality is in the very unhealthy / hazardous range. Keep windows and doors tightly sealed and run HEPA air filtration if available.',
        priority: 'high',
        category: 'emergency',
        iconName: 'shield-checkmark-outline',
      });
    } else if (airQuality.usAqi > 150) {
      list.push({
        id: 'aqi_unhealthy',
        title: isId
          ? 'Wajib Gunakan Masker Respirator (N95/KN95) di Luar'
          : 'Wear Respirator Mask (N95/KN95) Outdoors',
        description: isId
          ? 'Kadar partikulat halus (PM2.5) meningkat tajam. Kurangi paparan luar ruangan dan gunakan masker pelindung standar saat bepergian.'
          : 'Fine particulate matter (PM2.5) levels are elevated. Reduce outdoor exposure and wear a well-fitted protective mask if commuting.',
        priority: 'high',
        category: 'health',
        iconName: 'medkit-outline',
      });
    } else if (airQuality.usAqi > 100) {
      list.push({
        id: 'aqi_sensitive',
        title: isId
          ? 'Kelompok Sensitif Disarankan Batasi Aktivitas Berat di Luar'
          : 'Sensitive Groups Should Limit Outdoor Strenuous Work',
        description: isId
          ? 'Anak-anak, lansia, dan penderita asma/gangguan pernapasan dianjurkan sering beristirahat dan menghindari olahraga berat di luar.'
          : 'Children, older adults, and individuals with asthma or cardiovascular conditions should take frequent breaks and avoid intense outdoor workouts.',
        priority: 'medium',
        category: 'health',
        iconName: 'walk-outline',
      });
    } else if (airQuality.usAqi > 50) {
      list.push({
        id: 'aqi_moderate',
        title: isId
          ? 'Kualitas Udara Sedang — Pantau Kelompok Sensitif'
          : 'Moderate Air Quality — Monitor Sensitive Groups',
        description: isId
          ? 'Kualitas udara dapat diterima. Kelompok sensitif sebaiknya memantau gejala jika beraktivitas lama di luar.'
          : 'Air quality is acceptable. Sensitive individuals should monitor symptoms during prolonged outdoor activity.',
        priority: 'medium',
        category: 'health',
        iconName: 'shield-checkmark-outline',
      });
    } else {
      list.push({
        id: 'aqi_good',
        title: isId
          ? 'Kualitas Udara Sangat Baik untuk Aktivitas Luar'
          : 'Ideal Air Quality for Outdoor Activities',
        description: isId
          ? 'Indeks polutan udara bersih dan aman. Sangat baik untuk olahraga luar ruangan dan ventilasi udara alami.'
          : 'Current environmental readings indicate clean atmospheric conditions. Great time for open ventilation and physical exercise.',
        priority: 'low',
        category: 'activity',
        iconName: 'fitness-outline',
      });
    }

    const closeHotspots = nearbyHotspots.filter((h) => (h.distanceKm ?? 999) < 25.0);
    if (closeHotspots.length > 0) {
      list.push({
        id: 'hotspot_proximity',
        title: isId
          ? 'Anomali Titik Panas Terdeteksi dalam 25 km'
          : 'Satellite Hotspot Detected Within 25 km',
        description: isId
          ? 'Satelit mendeteksi anomali termal di dekat area Anda. Pantau arah kepulan asap dan ikuti informasi resmi BPBD setempat.'
          : 'Thermal anomalies exist nearby. Check for visible smoke plumes and monitor local BPBD / forest management updates. Do not assume active ground fire without field verification.',
        priority: 'medium',
        category: 'emergency',
        iconName: 'flame-outline',
      });
    }

    list.push({
      id: 'medical_guidance',
      title: isId
        ? 'Konsultasi Medis Jika Mengalami Gejala Sesak Napas'
        : 'Seek Medical Care for Severe Symptoms',
      description: isId
        ? 'Jika mengalami batuk terus-menerus, sesak napas, atau nyeri dada, segera hubungi fasilitas kesehatan terdekat.'
        : 'If you experience persistent coughing, shortness of breath, or chest tightness, seek immediate consultation from health professionals. FIREGUARD provides environmental observations, not clinical diagnosis.',
      priority: 'low',
      category: 'health',
      iconName: 'medical-outline',
    });

    return list;
  },
};
