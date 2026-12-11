import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { withAlpha } from '../../../core/theme/colors';
import { useAppTheme } from '../../../core/theme/AppThemeContext';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { HourlyAqiPoint } from '../data/airQualityModel';

interface AqiTrendChartProps {
  points: readonly HourlyAqiPoint[];
}

export const AqiTrendChart: React.FC<AqiTrendChartProps> = ({ points }) => {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState<number>(300);
  const sliced = useMemo(() => points.slice(0, 16), [points]);

  const height = 152;
  const padLeft = 30;
  const padRight = 10;
  const padTop = 14;
  const padBottom = 24;

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setWidth(w);
  };

  const chart = useMemo(() => {
    if (sliced.length === 0) return null;
    const vals = sliced.map((p) => p.usAqi);
    const minRaw = Math.min(...vals);
    const maxRaw = Math.max(...vals);
    const minVal = Math.max(0, Math.floor(minRaw / 25) * 25);
    const maxVal = Math.max(minVal + 25, Math.ceil((maxRaw + 10) / 25) * 25);

    const innerW = Math.max(10, width - padLeft - padRight);
    const innerH = height - padTop - padBottom;
    const barW = Math.max(4, Math.min(12, (innerW / sliced.length) * 0.42));

    const coords = sliced.map((pt, idx) => {
      const x =
        sliced.length === 1
          ? padLeft + innerW / 2
          : padLeft + (idx / (sliced.length - 1)) * innerW;
      const ratio = (pt.usAqi - minVal) / (maxVal - minVal || 1);
      const y = padTop + innerH * (1 - ratio);
      const barH = Math.max(2, padTop + innerH - y);
      return { x, y, barH, point: pt };
    });

    let linePath = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 1; i < coords.length; i += 1) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const cx = ((prev.x + curr.x) / 2).toFixed(1);
      linePath += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
    }

    const baseLineY = (padTop + innerH).toFixed(1);
    const areaPath =
      `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseLineY}` +
      ` L ${coords[0].x.toFixed(1)} ${baseLineY} Z`;

    const yTicks = [minVal, Math.round((minVal + maxVal) / 2), maxVal];

    return { coords, linePath, areaPath, yTicks, minVal, maxVal, innerH, barW, baseLineY };
  }, [sliced, width]);

  if (!chart) {
    return (
      <View style={styles.empty}>
        <Text style={[styles.emptyText, { color: colors.secondaryText }]}>No forecast data available</Text>
      </View>
    );
  }

  return (
    <View onLayout={onLayout} style={styles.container}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="aqiGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.signalLime} stopOpacity="0.22" />
            <Stop offset="100%" stopColor={colors.signalLime} stopOpacity="0.01" />
          </LinearGradient>
        </Defs>

        {chart.yTicks.map((tick) => {
          const ratio = (tick - chart.minVal) / (chart.maxVal - chart.minVal || 1);
          const y = padTop + chart.innerH * (1 - ratio);
          return (
            <React.Fragment key={tick}>
              <Line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={colors.hairlineBorderStrong}
                strokeWidth={1}
              />
              <SvgText
                x={2}
                y={y + 3}
                fontSize={9.5}
                fill={colors.secondaryText}
              >
                {String(tick)}
              </SvgText>
            </React.Fragment>
          );
        })}

        {chart.coords.map((c, idx) => (
          <Rect
            key={`bar-${idx}`}
            x={c.x - chart.barW / 2}
            y={c.y}
            width={chart.barW}
            height={c.barH}
            rx={2}
            fill={withAlpha(colors.signalLime, 0.14)}
          />
        ))}

        <Path d={chart.areaPath} fill="url(#aqiGrad)" />
        <Path
          d={chart.linePath}
          fill="none"
          stroke={colors.signalLime}
          strokeWidth={2}
          strokeLinecap="round"
        />

        {chart.coords.map((c, idx) => {
          if (idx % 4 !== 0) return null;
          return (
            <React.Fragment key={`lbl-${idx}`}>
              <Circle cx={c.x} cy={c.y} r={2.5} fill={colors.signalLime} />
              <SvgText
                x={c.x}
                y={height - 6}
                fontSize={9.5}
                fill={colors.secondaryText}
                textAnchor="middle"
              >
                {DateFormatters.formatTime(c.point.time)}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 152,
  },
  empty: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 12,
  },
});
