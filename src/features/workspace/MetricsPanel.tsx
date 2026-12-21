import { Button, Grid, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { useCallback, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { SummaryCard } from '../../components/admin/SummaryCard';
import type { AdminScope } from '../../layouts/AdminLayout';
import { useManagementRequest } from '../management/hooks/useManagementRequest';
import { getWorkspace, type Metrics, type MetricValues, type Search } from './api';
import { LoadingError } from './WorkspaceLayout';
import { MetricTrend, type MetricSeries } from './MetricTrend';

export type Figure = readonly [string, keyof MetricValues, string?];
export const bookingFigures: Figure[] = [
  ['Total Bookings', 'bookings', '/bookings'],
  ['Stored Paid Bookings', 'paid', '/bookings?paymentStatus=paid'],
  ['Tickets Sold', 'purchasedUnits', '/bookings?paymentStatus=paid'],
];
export const gateFigures: Figure[] = [
  ['Observed Check-ins', 'observedScans', '/gate-operations?tab=scans'],
  ['Marked Scanned', 'terminalScans', '/gate-operations?tab=scans&scanStatus=SCANNED'],
];

export function MetricsPanel({ path, figures, fixed, dates = true, embedded = false }: {
  path: string; figures: Figure[]; fixed?: Search; dates?: boolean; embedded?: boolean;
}) {
  const { selected } = useOutletContext<AdminScope>();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [granularity, setGranularity] = useState('day');
  const [applied, setApplied] = useState({ from: '', to: '', granularity: 'day' });
  const key = JSON.stringify({ organizationId: selected?.id, ...fixed, ...applied });
  const load = useCallback((signal: AbortSignal) => getWorkspace<Metrics>(path, JSON.parse(key) as Search, signal), [path, key]);
  const data = useManagementRequest(load);
  const trend = data.data?.trend ?? [];
  const series: MetricSeries[] = figures.filter(([, metric], index) => !index || trend.some((entry) => metric in entry) ||
    (embedded && metric === 'purchasedUnits')).map(([name, metric]) => [metric, name]);
  const valid = (!from && !to) || (Boolean(from && to) && from <= to);
  const exactWindow = applied.from ? new URLSearchParams({ from: applied.from, to: applied.to }) : null;

  const trendPanel = <MetricTrend title={embedded ? 'Performance Over Time' : 'Trend'} trend={trend} series={series} granularity={applied.granularity} />;
  const dateControls = dates && <Paper variant="outlined" sx={{ p: 3 }}>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, alignItems: 'center',
        '& .MuiFormControl-root': { minWidth: { xs: '100%', sm: 140 } } }}>
        <TextField type="date" size="small" label="From date (IST)" value={from} onChange={(event) => setFrom(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField type="date" size="small" label="To date (IST)" value={to} onChange={(event) => setTo(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField select size="small" label="Granularity" value={granularity} onChange={(event) => setGranularity(event.target.value)}>
          <MenuItem value="day">Daily</MenuItem><MenuItem value="week">Weekly</MenuItem><MenuItem value="month">Monthly</MenuItem>
        </TextField>
        <Button variant="contained" disabled={!valid} onClick={() => setApplied({ from, to, granularity })}>Apply</Button>
        <Button variant="outlined" color="secondary" onClick={data.refresh}>Refresh</Button>
      </Stack>
    </Paper>;

  return <Stack spacing={4}>
    {embedded ? trendPanel : dateControls}
    <LoadingError loading={data.loading} error={data.error} retry={data.refresh} />
    {embedded && dateControls}
    <Grid container spacing={4}>
      {figures.map(([label, field, to]) => {
        // Event analytics uses start_date. The event directory has no equivalent date filter.
        const link = to && !(exactWindow && to.split('?')[0] === '/events') ? to + (exactWindow ? (to.includes('?') ? '&' : '?') + exactWindow : '') +
          (fixed?.eventId ? (to.includes('?') || exactWindow ? '&' : '?') + 'eventId=' + fixed.eventId : '') : undefined;
        return <Grid size={embedded ? { xs: 12, sm: 4 } : { xs: 12, sm: 6, lg: 3 }} key={field}>
          {embedded ? <Stack spacing={1} sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
            <Typography variant="caption" color="text.secondary">{label}</Typography>
            <Typography variant="subtitle1">{data.data?.[field]?.toLocaleString('en-IN') ?? '—'}</Typography>
            {link && <Button component={Link} to={link} color="secondary" size="small" sx={{ alignSelf: 'flex-start', p: 0 }}>
              View records
            </Button>}
          </Stack> : <SummaryCard title={label} value={data.data?.[field] ?? undefined} description={data.data?.[field] == null ? 'Unavailable' : 'Verified linked records'}
            footer={link ? <Button component={Link} to={link} color="secondary" size="small">View records</Button> : undefined} />}
        </Grid>;
      })}
    </Grid>
    {data.data && <Typography variant="caption" color="text.secondary">Verified linked records only</Typography>}
    {!embedded && dates && <Paper elevation={0} sx={{ p: 5 }}>{trendPanel}</Paper>}
  </Stack>;
}
