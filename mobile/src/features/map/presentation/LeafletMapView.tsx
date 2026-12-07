import React, { useMemo, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { AppColors } from '../../../core/theme/colors';
import { HotspotModel, getHotspotStatusColor } from '../../hotspots/data/hotspotModel';

interface WebViewHandle {
  injectJavaScript: (script: string) => void;
}

const NativeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebViewHandle> }
>;

export interface RegionalAqiPoint {
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
  readonly aqi: number;
  readonly pm25: number;
  readonly cat: string;
}

export interface MapCommand {
  readonly id: number;
  readonly lat: number;
  readonly lon: number;
  readonly zoom: number;
}

interface LeafletMapViewProps {
  centerLat: number;
  centerLon: number;
  alertRadiusKm: number;
  showHotspots: boolean;
  showAirQuality: boolean;
  hotspots: readonly HotspotModel[];
  selectedHotspotId: string | null;
  regionalAqiPoints: readonly RegionalAqiPoint[];
  mapCommand: MapCommand | null;
  onSelectHotspot: (hotspot: HotspotModel) => void;
  onSelectAqiPoint: (point: RegionalAqiPoint) => void;
  onTapMap: () => void;
}

function getAqiColor(aqi: number): string {
  if (aqi <= 50) return AppColors.statusGood;
  if (aqi <= 100) return AppColors.statusModerate;
  if (aqi <= 150) return AppColors.statusUnhealthySensitive;
  if (aqi <= 200) return AppColors.statusUnhealthy;
  if (aqi <= 300) return AppColors.statusVeryUnhealthy;
  return AppColors.statusHazardous;
}

function buildLeafletHtml(props: {
  centerLat: number;
  centerLon: number;
  alertRadiusKm: number;
  showHotspots: boolean;
  showAirQuality: boolean;
  hotspotsPayload: Array<{
    id: string;
    lat: number;
    lon: number;
    color: string;
    selected: boolean;
  }>;
  aqiPayload: Array<{
    name: string;
    lat: number;
    lon: number;
    aqi: number;
    color: string;
  }>;
}): string {
  const configJson = JSON.stringify(props);
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #0F141A;
      overflow: hidden;
    }
    .leaflet-tile-pane { filter: invert(1) hue-rotate(190deg) brightness(0.9) contrast(0.95) saturate(0.55); }
    .aqi-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 3px 7px;
      border-radius: 12px;
      border: 1.5px solid #FFFFFF;
      color: #FFFFFF;
      font-family: -apple-system, BlinkMacSystemFont, 'Roboto', sans-serif;
      font-size: 10px;
      font-weight: 700;
      box-shadow: 0 2px 6px rgba(0,0,0,0.25);
      white-space: nowrap;
    }
    .hs-dot {
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      color: #FFFFFF;
      font-weight: 700;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    }
    .center-pin {
      width: 26px;
      height: 26px;
      border-radius: 13px;
      background: #FF7A3D;
      border: 2px solid #FFFFFF;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #FFFFFF;
      font-size: 12px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.35);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const init = ${configJson};
    const map = L.map('map', {
      zoomControl: false,
      attributionControl: false
    }).setView([init.centerLat, init.centerLon], 9);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      minZoom: 2
    }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);

    function emit(payload) {
      const msg = JSON.stringify(payload);
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent) {
        window.parent.postMessage(msg, '*');
      }
    }

    map.on('click', function() {
      emit({ type: 'mapTap' });
    });

    function renderOverlays(cfg) {
      overlayGroup.clearLayers();

      if (cfg.showHotspots) {
        L.circle([cfg.centerLat, cfg.centerLon], {
          radius: cfg.alertRadiusKm * 1000,
          color: 'rgba(255, 122, 61, 0.7)',
          weight: 1.5,
          fillColor: 'rgba(255, 122, 61, 0.08)',
          fillOpacity: 1
        }).addTo(overlayGroup);
      }

      if (cfg.showAirQuality) {
        cfg.aqiPayload.forEach(function(pt) {
          const icon = L.divIcon({
            className: '',
            iconSize: [44, 24],
            iconAnchor: [22, 12],
            html: '<div class="aqi-pill" style="background:' + pt.color + '">AQI ' + pt.aqi + '</div>'
          });
          const marker = L.marker([pt.lat, pt.lon], { icon: icon }).addTo(overlayGroup);
          marker.on('click', function(ev) {
            L.DomEvent.stopPropagation(ev);
            emit({ type: 'aqiTap', name: pt.name });
          });
        });
      }

      if (cfg.showHotspots) {
        const centerIcon = L.divIcon({
          className: '',
          iconSize: [26, 26],
          iconAnchor: [13, 13],
          html: '<div class="center-pin">◎</div>'
        });
        L.marker([cfg.centerLat, cfg.centerLon], { icon: centerIcon }).addTo(overlayGroup);

        cfg.hotspotsPayload.forEach(function(hs) {
          const size = hs.selected ? 34 : 24;
          const border = hs.selected ? '3px solid #FFFFFF' : '1.5px solid rgba(255,255,255,0.85)';
          const icon = L.divIcon({
            className: '',
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
            html: '<div class="hs-dot" style="width:' + size + 'px;height:' + size + 'px;background:' + hs.color + ';border:' + border + ';font-size:' + (hs.selected ? 15 : 11) + 'px;">🔥</div>'
          });
          const marker = L.marker([hs.lat, hs.lon], { icon: icon }).addTo(overlayGroup);
          marker.on('click', function(ev) {
            L.DomEvent.stopPropagation(ev);
            emit({ type: 'hotspotTap', id: hs.id });
          });
        });
      }
    }

    renderOverlays(init);

    let lastCenterLat = init.centerLat;
    let lastCenterLon = init.centerLon;

    window.updateMapState = function(nextCfg) {
      renderOverlays(nextCfg);
      if (
        Math.abs(nextCfg.centerLat - lastCenterLat) > 0.0001 ||
        Math.abs(nextCfg.centerLon - lastCenterLon) > 0.0001
      ) {
        lastCenterLat = nextCfg.centerLat;
        lastCenterLon = nextCfg.centerLon;
        map.setView([nextCfg.centerLat, nextCfg.centerLon], 9, { animate: true });
      }
    };

    window.moveMapTo = function(lat, lon, zoom) {
      map.setView([lat, lon], zoom, { animate: true });
    };

    window.addEventListener('message', function(ev) {
      try {
        const data = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        if (data && data.type === 'moveMapTo') {
          window.moveMapTo(data.lat, data.lon, data.zoom);
        }
      } catch (_) {}
    });
  </script>
</body>
</html>`;
}

export const LeafletMapView: React.FC<LeafletMapViewProps> = ({
  centerLat,
  centerLon,
  alertRadiusKm,
  showHotspots,
  showAirQuality,
  hotspots,
  selectedHotspotId,
  regionalAqiPoints,
  mapCommand,
  onSelectHotspot,
  onSelectAqiPoint,
  onTapMap,
}) => {
  const webViewRef = useRef<WebViewHandle | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const payload = useMemo(
    () => ({
      centerLat,
      centerLon,
      alertRadiusKm,
      showHotspots,
      showAirQuality,
      hotspotsPayload: hotspots.map((hs) => ({
        id: hs.id,
        lat: hs.latitude,
        lon: hs.longitude,
        color: getHotspotStatusColor(hs.confidence),
        selected: hs.id === selectedHotspotId,
      })),
      aqiPayload: regionalAqiPoints.map((pt) => ({
        name: pt.name,
        lat: pt.lat,
        lon: pt.lon,
        aqi: pt.aqi,
        color: getAqiColor(pt.aqi),
      })),
    }),
    [
      centerLat,
      centerLon,
      alertRadiusKm,
      showHotspots,
      showAirQuality,
      hotspots,
      selectedHotspotId,
      regionalAqiPoints,
    ],
  );

  const initialHtml = useMemo(() => buildLeafletHtml(payload), [
    Platform.OS === 'web' ? payload : undefined,
  ]);

  const syncPayloadToWebView = React.useCallback(() => {
    if (Platform.OS !== 'web' && webViewRef.current) {
      webViewRef.current.injectJavaScript(
        `window.updateMapState && window.updateMapState(${JSON.stringify(payload)}); true;`,
      );
    }
  }, [payload]);

  // Update markers & radius smoothly on native without reloading tiles
  React.useEffect(() => {
    syncPayloadToWebView();
  }, [syncPayloadToWebView]);

  // Execute camera movement commands
  React.useEffect(() => {
    if (!mapCommand) return;
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({
          type: 'moveMapTo',
          lat: mapCommand.lat,
          lon: mapCommand.lon,
          zoom: mapCommand.zoom,
        }),
        '*',
      );
      return;
    }
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(
        `window.moveMapTo && window.moveMapTo(${mapCommand.lat}, ${mapCommand.lon}, ${mapCommand.zoom}); true;`,
      );
    }
  }, [mapCommand]);

  const handlePayloadMessage = React.useCallback(
    (rawData: string) => {
      try {
        const msg = JSON.parse(rawData) as { type?: string; id?: string; name?: string };
        if (msg.type === 'mapTap') {
          onTapMap();
        } else if (msg.type === 'hotspotTap' && msg.id) {
          const found = hotspots.find((h) => h.id === msg.id);
          if (found) onSelectHotspot(found);
        } else if (msg.type === 'aqiTap' && msg.name) {
          const found = regionalAqiPoints.find((p) => p.name === msg.name);
          if (found) onSelectAqiPoint(found);
        }
      } catch {
        // Ignore malformed messages
      }
    },
    [hotspots, onSelectAqiPoint, onSelectHotspot, onTapMap, regionalAqiPoints],
  );

  React.useEffect(() => {
    if (Platform.OS !== 'web') return;
    const listener = (ev: MessageEvent) => {
      if (typeof ev.data === 'string') {
        handlePayloadMessage(ev.data);
      }
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [handlePayloadMessage]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <iframe
          ref={iframeRef}
          srcDoc={initialHtml}
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="FIREGUARD Interactive Radar Map"
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <NativeWebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: initialHtml, baseUrl: 'https://fireguard.app/' }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="compatibility"
        setSupportMultipleWindows={false}
        onLoadEnd={syncPayloadToWebView}
        onMessage={(event: WebViewMessageEvent) =>
          handlePayloadMessage(event.nativeEvent.data)
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F141A',
  },
  webview: {
    flex: 1,
    backgroundColor: '#0F141A',
  },
});
