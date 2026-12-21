import { Box, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { SegmentedControl } from '../../components/admin/SegmentedControl';
import type { Metrics, MetricValues } from './api';

export type MetricSeries = readonly [keyof MetricValues, string];
const dateLabel = new Intl.DateTimeFormat('en-IN', { month: 'short', day: 'numeric', timeZone: 'Asia/Kolkata' });
const day = 86400000;

function PeriodChart({ trend, series, granularity }: {
  trend: Metrics['trend']; series: MetricSeries; granularity: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.floor(entry.contentRect.width))));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const [field, label] = series;
  const records = trend.map((bucket) => ({ time: Date.parse(bucket.date), value: bucket[field] })).filter(({ time }) => Number.isFinite(time));
  const points = records.flatMap(({ time, value }) => typeof value === 'number' && Number.isFinite(value) ? [{ time, value }] : []);
  const from = records[0]?.time ?? 0;
  const to = records.at(-1)?.time ?? from;
  const peak = Math.max(0, ...points.map(({ value }) => value));
  const rawStep = Math.max(1, peak / 4);
  const scale = 10 ** Math.floor(Math.log10(rawStep));
  const step = Math.ceil(rawStep / scale) * scale;
  const ticks = Array.from({ length: 5 }, (_, index) => index * step);
  const height = 278;
  const top = 14;
  const bottom = height - 30;
  const left = 46;
  const right = width - 15;
  const x = (time: number) => to === from ? (left + right) / 2 : left + (time - from) * (right - left) / (to - from);
  const y = (value: number) => bottom - (bottom - top) * value / (step * 4);
  const maxGap = day * (granularity === 'month' ? 32 : granularity === 'week' ? 7.5 : 1.5);
  const line = records.reduce((state, point) => {
    if (typeof point.value !== 'number' || !Number.isFinite(point.value)) return { ...state, prior: null };
    const join = state.prior !== null && point.time - state.prior <= maxGap;
    return { d: state.d + (join ? ' L' : ' M') + x(point.time) + ',' + y(point.value), prior: point.time };
  }, { d: '', prior: null as number | null }).d;
  const xCount = Math.min(width < 450 ? 3 : 6, records.length);
  const xLabels = Array.from({ length: xCount }, (_, index) => records[Math.round(index * (records.length - 1) / Math.max(1, xCount - 1))]);

  return <Box ref={ref} sx={{ minWidth: 0, width: '100%', position: 'relative' }}>
    <Box component="svg" role="img" aria-label={label + ' by period'} width="100%" height={height} viewBox={'0 0 ' + width + ' ' + height}
      sx={{ display: 'block', color: 'text.primary', '& text': { fontFamily: 'inherit', fontSize: 12, fill: 'var(--mui-palette-text-secondary)' } }}>
      {ticks.map((value) => <g key={value}>
        <line x1={left} x2={right} y1={y(value)} y2={y(value)} strokeDasharray={value ? '3 3' : undefined} stroke="var(--mui-palette-divider)" />
        {!!points.length && <text x={left - 8} y={y(value) + 4} textAnchor="end">{new Intl.NumberFormat('en-IN', { notation: 'compact' }).format(value)}</text>}
      </g>)}
      {xLabels.map(({ time }, index) => <text key={time} x={x(time)} y={height - 8}
        textAnchor={xLabels.length === 1 ? 'middle' : index === 0 ? 'start' : index === xLabels.length - 1 ? 'end' : 'middle'}>
        {dateLabel.format(time)}
      </text>)}
      {line && <path d={line} fill="none" stroke="currentColor" strokeWidth={2.5} />}
      {points.map(({ time, value }) => <Tooltip key={time} title={dateLabel.format(time) + ' · ' + value.toLocaleString('en-IN')} arrow>
        <circle cx={x(time)} cy={y(value)} r={points.length > 30 ? 2 : 4} fill="currentColor">
          <title>{dateLabel.format(time) + ' · ' + value.toLocaleString('en-IN')}</title>
        </circle>
      </Tooltip>)}
    </Box>
    {!points.length && <Typography variant="body2" color="text.secondary" sx={{ position: 'absolute', inset: '40% 14px auto 46px', textAlign: 'center' }}>
      {trend.length ? 'No recorded values for this metric.' : 'Choose a date range to view recorded periods.'}
    </Typography>}
  </Box>;
}

export function MetricTrend({ title, trend, series, granularity }: {
  title: string; trend: Metrics['trend']; series: readonly MetricSeries[]; granularity: string;
}) {
  const [metric, setMetric] = useState(series[0][0]);
  const [mode, setMode] = useState<'chart' | 'table'>('chart');
  const selected = series.find(([field]) => field === metric) ?? series[0];
  return <Stack spacing={4} sx={{ minWidth: 0 }}>
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
      <Typography component="h2" variant="subtitle1">{title}</Typography>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, minWidth: 0 }}>
        {series.length > 1 && <SegmentedControl label="Trend metric" options={series} value={selected[0]} onChange={setMetric} />}
        <SegmentedControl label="Trend view" options={([['chart', 'Chart'], ['table', 'Data table']] as const)} value={mode} onChange={setMode} />
      </Stack>
    </Stack>
    {mode === 'chart' ? <PeriodChart trend={trend} series={selected} granularity={granularity} /> :
      <TableContainer sx={{ maxHeight: 278, minHeight: 160 }}>
        <Table size="small" stickyHeader aria-label={title + ' data'}>
          <TableHead><TableRow><TableCell>Period (IST)</TableCell>{series.map(([field, label]) => <TableCell key={field} align="right">{label}</TableCell>)}</TableRow></TableHead>
          <TableBody>{trend.length ? trend.map((bucket) => <TableRow key={bucket.date}>
            <TableCell>{dateLabel.format(new Date(bucket.date))}</TableCell>
            {series.map(([field]) => <TableCell key={field} align="right">{bucket[field]?.toLocaleString('en-IN') ?? '—'}</TableCell>)}
          </TableRow>) : <TableRow><TableCell colSpan={series.length + 1}>No recorded periods.</TableCell></TableRow>}</TableBody>
        </Table>
      </TableContainer>}
  </Stack>;
}
