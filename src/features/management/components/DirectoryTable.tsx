import {
  Alert, Button, LinearProgress, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TablePagination, TableRow,
} from '@mui/material';
import type { ReactNode } from 'react';

interface Props {
  label: string;
  columns: string[];
  children: ReactNode;
  loading: boolean;
  error?: string;
  empty: boolean;
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  onRetry: () => void;
  toolbar?: ReactNode;
  cards?: ReactNode;
  compact?: boolean;
  minWidth?: number;
  numeric?: readonly string[];
}

export function DirectoryTable({
  label, columns, children, loading, error, empty, total, page, pageSize, onPage, onPageSize, onRetry, toolbar, cards, compact, minWidth, numeric = [],
}: Props) {
  return (
    <Paper elevation={0} sx={{ p: toolbar ? { xs: 3, sm: 5 } : 0, minWidth: 0, borderRadius: '12px' }}>
      {loading && <LinearProgress aria-label={'Loading ' + label.toLowerCase()} />}
      {error && !loading && (
        <Alert severity="error" action={<Button color="inherit" onClick={onRetry}>Retry</Button>}>{error}</Alert>
      )}
      {toolbar}
      {cards ?? <TableContainer role="region" aria-label={label + ' table scroll area'} tabIndex={0}
        sx={{ maxWidth: '100%', '&:focus-visible': { outline: '2px solid', outlineColor: 'workspace.focus', outlineOffset: -2 } }}>
        <Table aria-label={label} size={compact || !toolbar ? 'small' : 'medium'}
          sx={{ minWidth: minWidth ?? columns.length * 112, fontVariantNumeric: 'tabular-nums',
            '& .MuiTableCell-root': { borderColor: 'divider', px: 3, py: compact ? 2.5 : 3, fontSize: 13, lineHeight: 1.45 },
            '& .MuiTableCell-head': { py: 2, color: 'text.secondary', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' } }}>
          <TableHead sx={{ bgcolor: toolbar ? 'transparent' : 'background.default' }}>
            <TableRow>{columns.map((heading) => <TableCell key={heading} align={numeric.includes(heading) ? 'right' : undefined}>{heading}</TableCell>)}</TableRow>
          </TableHead>
          <TableBody>
            {children}
            {empty && !loading && !error && (
              <TableRow><TableCell colSpan={columns.length}>No matching records.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>}
      <TablePagination
        component="div"
        count={total}
        page={page}
        rowsPerPage={pageSize}
        rowsPerPageOptions={[10, 25, 50]}
        onPageChange={(_event, value) => onPage(value)}
        onRowsPerPageChange={(event) => onPageSize(Number(event.target.value))}
        slotProps={{ actions: { previousButton: { disabled: loading || page === 0 }, nextButton: { disabled: loading || (page + 1) * pageSize >= total } } }}
        sx={{ borderTop: 1, borderColor: 'divider', '& .MuiTablePagination-toolbar': { flexWrap: 'wrap', justifyContent: 'flex-end', px: 2 },
          '& .MuiTablePagination-displayedRows, & .MuiTablePagination-selectLabel': { fontSize: 12 } }}
      />
    </Paper>
  );
}
