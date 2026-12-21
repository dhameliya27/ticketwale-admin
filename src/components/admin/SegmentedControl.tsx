import { ToggleButton, ToggleButtonGroup } from '@mui/material';

export function SegmentedControl<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void;
}) {
  return <ToggleButtonGroup value={value} exclusive aria-label={label}
    onChange={(_event, next: T | null) => { if (next !== null) onChange(next); }}
    sx={{ alignSelf: 'flex-start', display: 'inline-flex', bgcolor: 'workspace.subtle', border: 1, borderColor: 'divider',
      borderRadius: '8px', p: '3px', gap: '2px', maxWidth: '100%', overflowX: 'auto',
      '& .MuiToggleButtonGroup-grouped': { border: 0, borderRadius: '6px', m: 0, px: 3, py: '5px', flexShrink: 0,
        lineHeight: 1.5, fontSize: 12, fontWeight: 500, color: 'text.secondary', whiteSpace: 'nowrap' },
      '& .MuiToggleButton-root.Mui-selected': { bgcolor: 'background.paper', color: 'text.primary', boxShadow: 1 },
      '& .MuiToggleButton-root:focus-visible': { outline: '2px solid', outlineColor: 'workspace.focus', outlineOffset: -2 } }}>
    {options.map(([key, text]) => <ToggleButton key={key} value={key}>{text}</ToggleButton>)}
  </ToggleButtonGroup>;
}
