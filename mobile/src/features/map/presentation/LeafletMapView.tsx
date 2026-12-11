import React, { useMemo, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { useAppTheme, type ThemeColors, type ThemeMode } from '../../../core/theme/AppThemeContext';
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
  themeMode: ThemeMode;
  onSelectHotspot: (hotspot: HotspotModel) => void;
  onSelectAqiPoint: (point: RegionalAqiPoint) => void;
  onTapMap: () => void;
}

function getAqiColor(aqi: number, colors: ThemeColors): string {
  if (aqi <= 50) return colors.statusGood;
  if (aqi <= 100) return colors.statusModerate;
  if (aqi <= 150) return colors.statusUnhealthySensitive;
  if (aqi <= 200) return colors.statusUnhealthy;
  if (aqi <= 300) return colors.statusVeryUnhealthy;
  return colors.statusHazardous;
}

function buildLeafletHtml(props: {
  centerLat: number;
  centerLon: number;
  alertRadiusKm: number;
  showHotspots: boolean;
  showAirQuality: boolean;
  themeMode: ThemeMode;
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
<html data-theme="${props.themeMode}">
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
      background: ${props.themeMode === 'light' ? '#F0F4F1' : '#070908'};
      overflow: hidden;
    }
    html[data-theme="dark"] .leaflet-tile-pane { filter: grayscale(1) invert(1) brightness(0.76) contrast(1.16); }
    html[data-theme="light"] .leaflet-tile-pane { filter: saturate(0.72) brightness(1.04) contrast(0.96); }
    .aqi-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--pill-bg);
      border: 1px solid var(--pill-border);
      color: var(--pill-text);
      font-family: -apple-system, BlinkMacSystemFont, 'Roboto', sans-serif;
      font-size: 10px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .aqi-dot {
      width: 6px;
      height: 6px;
      border-radius: 3px;
      display: inline-block;
    }
    .hs-dot {
      border-radius: 50%;
    }
    .hs-flame {
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      transform-origin: center center;
      filter: drop-shadow(0 0 6px rgba(240, 82, 82, 0.85));
      animation: flamePulse 1.4s ease-in-out infinite;
    }
    @keyframes flamePulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.12); }
    }
    .center-pin {
      width: 14px;
      height: 14px;
      border-radius: 7px;
      background: var(--pin-bg);
      border: 2.5px solid var(--pin-border);
      box-shadow: 0 0 0 2px #5CEBA4;
    }
    html[data-theme="dark"] { --pill-bg: rgba(14,17,15,.96); --pill-border: rgba(255,255,255,.16); --pill-text: #F4F6F5; --pin-bg: #FFFFFF; --pin-border: #070908; }
    html[data-theme="light"] { --pill-bg: rgba(255,255,255,.96); --pill-border: rgba(25,48,34,.18); --pill-text: #17231B; --pin-bg: #FFFFFF; --pin-border: #FFFFFF; }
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

    let currentCfg = init;

    map.on('click', function() {
      if (currentCfg && currentCfg.hotspotsPayload) {
        currentCfg = Object.assign({}, currentCfg, {
          hotspotsPayload: currentCfg.hotspotsPayload.map(function(item) {
            return Object.assign({}, item, { selected: false });
          })
        });
        renderOverlays(currentCfg);
      }
      emit({ type: 'mapTap' });
    });

    function renderOverlays(cfg) {
      overlayGroup.clearLayers();

      if (cfg.showHotspots) {
        L.circle([cfg.centerLat, cfg.centerLon], {
          radius: cfg.alertRadiusKm * 1000,
          color: 'rgba(255, 255, 255, 0.35)',
          weight: 1.2,
          dashArray: '5 5',
          fillColor: 'rgba(74, 222, 128, 0.05)',
          fillOpacity: 1
        }).addTo(overlayGroup);
      }

      if (cfg.showAirQuality) {
        cfg.aqiPayload.forEach(function(pt) {
          const icon = L.divIcon({
            className: '',
            iconSize: [56, 24],
            iconAnchor: [28, 12],
            html: '<div class="aqi-pill"><span class="aqi-dot" style="background:' + pt.color + '"></span>AQI ' + pt.aqi + '</div>'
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
          iconSize: [16, 16],
          iconAnchor: [8, 8],
          html: '<div class="center-pin"></div>'
        });
        L.marker([cfg.centerLat, cfg.centerLon], { icon: centerIcon }).addTo(overlayGroup);

        cfg.hotspotsPayload.forEach(function(hs) {
          let icon;
          if (hs.selected) {
            icon = L.divIcon({
              className: '',
              iconSize: [28, 28],
              iconAnchor: [14, 14],
              html: '<div class="hs-flame"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12.5 2C12.5 2 17 6.2 17 11.2C17 12.6 16.5 13.8 15.7 14.8C16.2 13.7 16.1 12.2 15.3 11.1C15.3 11.1 14.8 13.1 13.2 13.8C13.6 12.1 13.1 10.1 11.7 8.8C11.7 8.8 11.5 11.3 9.7 12.7C8.6 13.5 8 14.8 8 16.2C8 18.8 10 21 12.5 21C16.1 21 19 18.1 19 14.5C19 9.5 14.8 4.4 12.5 2Z" fill="' + hs.color + '" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 13.5C12 13.5 14.2 15.3 14.2 17.3C14.2 18.6 13.2 19.6 12 19.6C10.8 19.6 9.8 18.6 9.8 17.3C9.8 15.8 11 14.4 12 13.5Z" fill="#FDE047"/></svg></div>'
            });
          } else {
            const isLight = cfg.themeMode === 'light';
            const size = isLight ? 12 : 11;
            const border = isLight ? '1.8px solid #FFFFFF' : '1.5px solid #090C10';
            const shadow = isLight ? 'box-shadow:0 1px 3px rgba(15,23,42,0.38);' : '';
            icon = L.divIcon({
              className: '',
              iconSize: [size, size],
              iconAnchor: [size / 2, size / 2],
              html: '<div class="hs-dot" style="width:' + size + 'px;height:' + size + 'px;background:' + hs.color + ';border:' + border + ';' + shadow + '"></div>'
            });
          }
          const marker = L.marker([hs.lat, hs.lon], {
            icon: icon,
            zIndexOffset: hs.selected ? 1000 : 0
          }).addTo(overlayGroup);
          marker.on('click', function(ev) {
            L.DomEvent.stopPropagation(ev);
            map.setView([hs.lat, hs.lon], Math.max(map.getZoom(), 9), { animate: true });
            if (currentCfg && currentCfg.hotspotsPayload) {
              currentCfg = Object.assign({}, currentCfg, {
                hotspotsPayload: currentCfg.hotspotsPayload.map(function(item) {
                  return Object.assign({}, item, { selected: item.id === hs.id });
                })
              });
              renderOverlays(currentCfg);
            }
            emit({ type: 'hotspotTap', id: hs.id });
          });
        });
      }
    }

    renderOverlays(init);

    let lastCenterLat = init.centerLat;
    let lastCenterLon = init.centerLon;

    window.updateMapState = function(nextCfg) {
      currentCfg = nextCfg;
      document.documentElement.setAttribute('data-theme', nextCfg.themeMode);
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
      map.invalidateSize(); map.setView([lat, lon], zoom, { animate: true });
    };

    window.addEventListener('message', function(ev) {
      try {
        const data = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        if (data && data.type === 'moveMapTo') {
          window.moveMapTo(data.lat, data.lon, data.zoom);
        } else if (data && data.type === 'updateMapState' && data.payload) {
          window.updateMapState(data.payload);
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
  themeMode,
  onSelectHotspot,
  onSelectAqiPoint,
  onTapMap,
}) => {
  const { colors } = useAppTheme();
  const webViewRef = useRef<WebViewHandle | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const payload = useMemo(
    () => ({
      centerLat,
      centerLon,
      alertRadiusKm,
      showHotspots,
      showAirQuality,
      themeMode,
      hotspotsPayload: hotspots.map((hs) => ({
        id: hs.id,
        lat: hs.latitude,
        lon: hs.longitude,
        color:
          themeMode === 'light'
            ? hs.confidence === 'high'
              ? '#EF4444'
              : hs.confidence === 'nominal'
                ? '#F59E0B'
                : '#16A34A'
            : getHotspotStatusColor(hs.confidence),
        selected: hs.id === selectedHotspotId,
      })),
      aqiPayload: regionalAqiPoints.map((pt) => ({
        name: pt.name,
        lat: pt.lat,
        lon: pt.lon,
        aqi: pt.aqi,
        color: getAqiColor(pt.aqi, colors),
      })),
    }),
    [
      centerLat,
      centerLon,
      alertRadiusKm,
      showHotspots,
      showAirQuality,
      themeMode,
      hotspots,
      selectedHotspotId,
      regionalAqiPoints,
      colors,
    ],
  );

  const initialPayloadRef = useRef(payload);
  // HTML dan source object dibuat sekali agar WebView/iframe tidak reload dan reset kamera ke kota.
  const initialHtml = useMemo(() => buildLeafletHtml(initialPayloadRef.current), []);
  const webViewSource = useMemo(
    () => ({ html: initialHtml, baseUrl: 'https://fireguard.app/' }),
    [initialHtml],
  );

  const isMapReadyRef = useRef(false);
  const pendingCommandRef = useRef<MapCommand | null>(null);

  const sendMoveCommand = React.useCallback((cmd: MapCommand) => {
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ type: 'moveMapTo', lat: cmd.lat, lon: cmd.lon, zoom: cmd.zoom }), '*');
      return;
    }
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`window.moveMapTo && window.moveMapTo(${cmd.lat}, ${cmd.lon}, ${cmd.zoom}); true;`);
    }
  }, []);

  const syncPayloadToMap = React.useCallback(() => {
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ type: 'updateMapState', payload }),
        '*',
      );
      return;
    }
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(
        `window.updateMapState && window.updateMapState(${JSON.stringify(payload)}); true;`,
      );
    }
  }, [payload]);

  const handleMapLoaded = React.useCallback(() => {
    isMapReadyRef.current = true;
    syncPayloadToMap();
    if (pendingCommandRef.current) {
      sendMoveCommand(pendingCommandRef.current);
      pendingCommandRef.current = null;
    }
  }, [syncPayloadToMap, sendMoveCommand]);

  // Update marker & radius tanpa reload tile atau reset posisi kamera
  React.useEffect(() => {
    syncPayloadToMap();
  }, [syncPayloadToMap]);

  // Execute camera movement commands (tepat satu kali per command)
  React.useEffect(() => {
    if (!mapCommand) return;
    if (!isMapReadyRef.current) {
      pendingCommandRef.current = mapCommand;
      return;
    }
    pendingCommandRef.current = null;
    sendMoveCommand(mapCommand);
  }, [mapCommand, sendMoveCommand]);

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
      <View style={[styles.container, { backgroundColor: colors.bgCanvas }]}>
        <iframe
          ref={iframeRef}
          srcDoc={initialHtml}
          onLoad={handleMapLoaded}
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="FIREGUARD Interactive Radar Map"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bgCanvas }]}>
      <NativeWebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={webViewSource}
        style={[styles.webview, { backgroundColor: colors.bgCanvas }]}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="compatibility"
        setSupportMultipleWindows={false}
        onLoadEnd={handleMapLoaded}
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
  },
  webview: {
    flex: 1,
  },
});
