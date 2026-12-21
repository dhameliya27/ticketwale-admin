import { SvgIcon, type SvgIconProps } from '@mui/material';

const paths = {
  dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
  shield: 'M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10ZM12 8v4m0 4h.01',
  building: 'M6 22V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v18H6Zm0 0H3v-8l3-1m11-5 4 2v12h-4M10 7h3m-3 4h3m-3 4h3m-3 7v-3h3v3',
  calendar: 'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm4-3v6m8-6v6M3 10h18',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-4-12a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  receipt: 'M5 3l2 1 2-1 3 1 3-1 2 1 2-1v18l-2-1-2 1-3-1-3 1-2-1-2 1V3Zm4 5h6m-6 4h6m-6 4h6',
  ticket: 'M4 5h16a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2Zm10 0v2m0 4v2m0 4v2',
  wallet: 'M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h15V8H5a2 2 0 0 1 0-4m15 8h-6a2 2 0 0 0 0 5h6m-6-2.5h.01',
  team: 'M13 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm6 7v8m4-4h-8m6.8-2.8-5.6 5.6m0-5.6 5.6 5.6',
  scan: 'M3 7V4a1 1 0 0 1 1-1h3m10 0h3a1 1 0 0 1 1 1v3m0 10v3a1 1 0 0 1-1 1h-3m-10 0H4a1 1 0 0 1-1-1v-3m2-5h14',
  chat: 'M21 11a8 8 0 0 1-8 8H8l-5 3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3Z',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0',
  chart: 'M3 3v18h18m-13-5v-4m5 4V7m5 9v-7',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 12h8m-8 4h8m-5-4v8',
  key: 'M15 14a6 6 0 1 0-4.7-9.7 6 6 0 0 0-.8 6.6L3 17.5V21h4v-3h3v-3l2-2m4-5h.01',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0Zm-2 4 6 6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  panel: 'M4 4h16v16H4zM9 4v16m7-11-3 3 3 3',
  close: 'm6 6 12 12M18 6 6 18',
  chevron: 'm6 9 6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  filter: 'M4 7h16M4 17h16M8 4v6m8 4v6',
  refresh: 'M20 7v5h-5M4 17v-5h5m-4 0a7 7 0 0 1 12-5l3 5M4 12l3 5a7 7 0 0 0 12-5',
  download: 'M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  edit: 'm14 6 4 4M4 20l4.5-1L20 7l-3-3L5 16Z',
  delete: 'M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6m4-6v6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-13-3a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01',
} as const;

export function AdminIcon({ name, ...props }: SvgIconProps & { name: keyof typeof paths }) {
  return <SvgIcon fontSize="small" {...props}><path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round" /></SvgIcon>;
}
