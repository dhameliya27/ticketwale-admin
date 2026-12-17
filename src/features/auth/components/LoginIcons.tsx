import SvgIcon from '@mui/material/SvgIcon';

const paths = {
  email: 'M4 5h16v14H4z M4 7l8 6 8-6',
  password: 'M6 11h12v9H6z M8 11V7a4 4 0 1 1 8 0v4 M12 15v2',
  show: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  hide: 'M3 3l18 18 M10.6 6.1 12 6c6.4 0 10 6 10 6a18 18 0 0 1-3 3.4 M6.3 7.5A17 17 0 0 0 2 12s3.6 6 10 6c1.6 0 3-.4 4.2-.9 M10 10a3 3 0 0 0 4 4',
};

export function LoginIcon({ icon }: { icon: keyof typeof paths }) {
  return (
    <SvgIcon sx={{ fontSize: 16 }}>
      <path d={paths[icon]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </SvgIcon>
  );
}
