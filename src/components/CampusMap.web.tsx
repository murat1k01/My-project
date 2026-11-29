import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import type { CampusPlace } from '../data/campus';
import { useI18n } from '../i18n/LanguageContext';
import { brand } from '../theme/brand';
import { useTheme } from '../theme/ThemeContext';
import { radius } from '../theme/metrics';
import { type } from '../theme/typography';
import type { CampusMapProps } from './CampusMap';

const W = 1000;
const H = 640;
const PAD = 70;
/** Высота «здания» в 3D-схеме по типу: главный корпус выше общежитий */
const HEIGHT: Record<CampusPlace['kind'], number> = { main: 120, dorm: 80, shop: 40 };

/**
 * Веб-версия: react-native-maps в браузере не работает, поэтому это схема кампуса по координатам OpenStreetMap.
 * Обычный режим — вид сверху; 3D — изометрия: здания стоят объёмными блоками на наклонной плоскости.
 */
export default function CampusMap({ places, stops, selectedId, onSelect, mode3d }: CampusMapProps) {
  const { colors } = useTheme();
  const { t, tr } = useI18n();
  const lats = [...places.map((p) => p.lat), ...stops.map((s) => s.lat)];
  const lons = [...places.map((p) => p.lon), ...stops.map((s) => s.lon)];
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  // Долгота на широте Алматы «короче» широты: учитываем, чтобы схема не была растянута
  const k = Math.cos((43.245 * Math.PI) / 180);
  const spanX = (maxLon - minLon) * k || 0.001;
  const spanY = maxLat - minLat || 0.001;

  // Нормализуем точку в квадрат 0..1 (x — восток, y — север)
  const nx = (lon: number) => ((lon - minLon) * k) / Math.max(spanX, spanY);
  const ny = (lat: number) => (lat - minLat) / Math.max(spanX, spanY);

  // Проекции: сверху и изометрия
  const flat = (lon: number, lat: number) => {
    const scale = Math.min(W - PAD * 2, H - PAD * 2);
    return [PAD + nx(lon) * scale + (W - PAD * 2 - (spanX / Math.max(spanX, spanY)) * scale) / 2, H - PAD - ny(lat) * scale - (H - PAD * 2 - (spanY / Math.max(spanX, spanY)) * scale) / 2];
  };
  const isoScale = 560;
  const iso = (lon: number, lat: number, z = 0) => {
    const x = nx(lon);
    const y = ny(lat);
    return [W / 2 + (x - y) * isoScale * 0.866, H * 0.62 - (x + y) * isoScale * 0.5 + 280 - z];
  };
  const point = (lon: number, lat: number) => (mode3d ? iso(lon, lat) : flat(lon, lat));

  // Плоскость земли в изометрии
  const ground = [iso(minLon, minLat), iso(maxLon, minLat), iso(maxLon, maxLat), iso(minLon, maxLat)];
  const pts = (list: number[][]) => list.map(([a, b]) => `${a},${b}`).join(' ');

  /** Объёмный блок здания: верхняя грань и две боковые */
  const block = (place: CampusPlace, selected: boolean) => {
    const size = 0.035;
    const h = HEIGHT[place.kind] * (selected ? 1.15 : 1);
    const dLon = (size * Math.max(spanX, spanY)) / k;
    const dLat = size * Math.max(spanX, spanY);
    const a = [place.lon - dLon, place.lat - dLat];
    const b = [place.lon + dLon, place.lat - dLat];
    const c = [place.lon + dLon, place.lat + dLat];
    const d = [place.lon - dLon, place.lat + dLat];
    const top = [a, b, c, d].map(([lo, la]) => iso(lo, la, h));
    const base = [a, b, c, d].map(([lo, la]) => iso(lo, la, 0));
    // Видимые боковые грани в этой изометрии — юг (a-b) и запад (a-d)
    const south = [base[0], base[1], top[1], top[0]];
    const west = [base[3], base[0], top[0], top[3]];
    const [lx, ly] = iso(place.lon, place.lat, h);
    const short = place.kind === 'main' ? 'ALT' : `№${place.id.replace(/\D/g, '')}`;
    return (
      <g key={place.id} onClick={() => onSelect(place.id)} style={{ cursor: 'pointer' }}>
        <polygon points={pts(west)} fill="#0A1A2E" stroke={brand.gold} strokeWidth={1.5} />
        <polygon points={pts(south)} fill="#12294A" stroke={brand.gold} strokeWidth={1.5} />
        <polygon points={pts(top)} fill={selected ? brand.gold : brand.navy} stroke={brand.gold} strokeWidth={2} />
        <text x={lx} y={ly + 6} fontSize={18} fontWeight={700} textAnchor="middle" fill={selected ? brand.navy : '#FFFFFF'}>
          {short}
        </text>
        {selected ? (
          <text x={lx} y={ly - 34} fontSize={24} fontWeight={700} textAnchor="middle" fill={colors.text} stroke={colors.surfaceAlt} strokeWidth={6} paintOrder="stroke">
            {tr(place.name)}
          </text>
        ) : null}
      </g>
    );
  };

  // В 3D дальние здания рисуются первыми, чтобы ближние их перекрывали
  const ordered = [...places].sort((p, q) => nx(q.lon) + ny(q.lat) - (nx(p.lon) + ny(p.lat)));

  return (
    <View style={styles.container}>
      <View style={[styles.map, { backgroundColor: colors.surfaceAlt, borderColor: 'rgba(212, 183, 124, 0.5)' }]}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: '100%' }} role="img" aria-label={t('mapTitle')}>
          {mode3d ? (
            <>
              <polygon points={pts(ground)} fill="#DCE8D2" stroke={colors.border} strokeWidth={2} />
              {Array.from({ length: 7 }, (_, i) => {
                const f = i / 6;
                const lon = minLon + (maxLon - minLon) * f;
                const lat = minLat + (maxLat - minLat) * f;
                return (
                  <g key={i}>
                    <line x1={iso(lon, minLat)[0]} y1={iso(lon, minLat)[1]} x2={iso(lon, maxLat)[0]} y2={iso(lon, maxLat)[1]} stroke="#BFD0B3" strokeWidth={1} />
                    <line x1={iso(minLon, lat)[0]} y1={iso(minLon, lat)[1]} x2={iso(maxLon, lat)[0]} y2={iso(maxLon, lat)[1]} stroke="#BFD0B3" strokeWidth={1} />
                  </g>
                );
              })}
            </>
          ) : (
            <>
              {Array.from({ length: 9 }, (_, i) => (
                <line key={`v${i}`} x1={(W / 8) * i} y1={0} x2={(W / 8) * i} y2={H} stroke={colors.border} strokeWidth={1} />
              ))}
              {Array.from({ length: 6 }, (_, i) => (
                <line key={`h${i}`} x1={0} y1={(H / 5) * i} x2={W} y2={(H / 5) * i} stroke={colors.border} strokeWidth={1} />
              ))}
            </>
          )}
          {stops.map((stop) => {
            const [x, y] = point(stop.lon, stop.lat);
            return (
              <g key={`${stop.name}-${stop.lat}`}>
                <circle cx={x} cy={y} r={9} fill="#438453" stroke="#FFFFFF" strokeWidth={3} />
                <text x={x + 14} y={y + 5} fontSize={18} fill={colors.textMuted}>
                  {stop.name}
                </text>
              </g>
            );
          })}
          {mode3d
            ? ordered.map((place) => block(place, place.id === selectedId))
            : [...places]
                .sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId))
                .map((place) => {
                  const selected = place.id === selectedId;
                  const [x, y] = flat(place.lon, place.lat);
                  const short = place.kind === 'main' ? 'ALT' : `№${place.id.replace(/\D/g, '')}`;
                  return (
                    <g key={place.id} onClick={() => onSelect(place.id)} style={{ cursor: 'pointer' }}>
                      <circle cx={x} cy={y} r={selected ? 30 : 24} fill={brand.navy} stroke={brand.gold} strokeWidth={selected ? 6 : 4} />
                      <text x={x} y={y + 7} fontSize={selected ? 20 : 17} fontWeight={700} textAnchor="middle" fill="#FFFFFF">
                        {short}
                      </text>
                      {selected ? (
                        <text x={x} y={y + 58} fontSize={24} fontWeight={700} textAnchor="middle" fill={colors.text} stroke={colors.surfaceAlt} strokeWidth={6} paintOrder="stroke">
                          {tr(place.name)}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
        </svg>
      </View>
      <Text style={[type.caption, { color: colors.textMuted }]}>{mode3d ? t('map3dWebNote') : t('mapWebNote')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  map: {
    width: '100%',
    aspectRatio: W / H,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
