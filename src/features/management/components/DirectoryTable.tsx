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
}

export function DirectoryTable({
  label, columns, children, loading, error, empty, total, page, pageSize, onPage, onPageSize, onRetry, toolbar, cards, compact, minWidth,
}: Props) {
  return (
    <Paper elevation={0} variant="outlined" sx={{ p: toolbar ? 5 : 0 }}>
      {loading && <LinearProgress aria-label={'Loading ' + label.toLowerCase()} />}
      {error && !loading && (
        <Alert severity="error" action={<Button color="inherit" onClick={onRetry}>Retry</Button>}>{error}</Alert>
      )}
      {toolbar}
      {cards ?? <TableContainer>
        <Table aria-label={label} size={compact || !toolbar ? 'small' : 'medium'} sx={{ minWidth: minWidth ?? columns.length * 128 }}>
          <TableHead sx={{ bgcolor: toolbar ? 'transparent' : 'background.default' }}>
            <TableRow>{columns.map((heading) => <TableCell key={heading} sx={{ fontWeight: 650 }}>{heading}</TableCell>)}</TableRow>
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
        sx={{ '& .MuiTablePagination-toolbar': { flexWrap: 'wrap', justifyContent: 'flex-end' } }}
      />
    </Paper>
  );
}
