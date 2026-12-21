import { Alert, Button, Checkbox, FormControlLabel, IconButton, InputAdornment, Paper, Stack, TextField, Typography } from '@mui/material';
import { useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../hooks/useAuth';
import { AuthApiError } from '../services/authApi';
import { getLoginErrors } from '../validation/login';
import { LoginIcon } from './LoginIcons';

const inputStyles = {
  '& .MuiOutlinedInput-root': { height: 42, borderRadius: '8px', fontSize: '0.875rem' },
  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'divider' },
  '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'workspace.focus' },
  '& .MuiInputBase-input::placeholder': { color: 'text.secondary', opacity: 0.85 },
};

export function LoginForm() {
  const { signIn, sessionError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ReturnType<typeof getLoginErrors>>({});
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingApproval, setPendingApproval] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const pending = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;

    const credentials = { email: email.trim(), password, rememberMe };
    const nextErrors = getLoginErrors(credentials);
    setErrors(nextErrors);
    setErrorMessage('');
    setPendingApproval(false);
    if (Object.keys(nextErrors).length) return;

    pending.current = true;
    setSubmitting(true);
    try {
      await signIn(credentials);
    } catch (error) {
      setErrorMessage(error instanceof AuthApiError ? error.message : 'Authentication is temporarily unavailable.');
      if (error instanceof AuthApiError && error.code === 'ORGANIZER_PENDING_APPROVAL') setPendingApproval(true);
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Paper
      elevation={0}
      sx={{ width: '100%', p: { xs: 5, sm: 6 }, border: 1, borderColor: 'divider', borderRadius: '12px' }}
    >
      <Stack component="form" onSubmit={handleSubmit} noValidate sx={{ gap: 4 }}>
        {(errorMessage || sessionError) &&
          <Alert severity={pendingApproval ? 'info' : 'error'} sx={{ whiteSpace: 'pre-line' }}>{errorMessage || sessionError}</Alert>}
        <Stack spacing={1.5}>
          <Typography component="label" variant="body2" htmlFor="login-email" sx={{ fontWeight: 600 }}>
            Email address *
          </Typography>
          <TextField
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            disabled={submitting}
            required
            error={Boolean(errors.email)}
            helperText={errors.email}
            onChange={(event) => { setEmail(event.target.value); setErrors((previous) => ({ ...previous, email: undefined })); }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><LoginIcon icon="email" /></InputAdornment> } }}
            sx={inputStyles}
          />
        </Stack>
        <Stack spacing={1.5}>
          <Typography component="label" variant="body2" htmlFor="login-password" sx={{ fontWeight: 600 }}>
            Password *
          </Typography>
          <TextField
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            disabled={submitting}
            required
            error={Boolean(errors.password)}
            helperText={errors.password}
            onChange={(event) => { setPassword(event.target.value); setErrors((previous) => ({ ...previous, password: undefined })); }}
            slotProps={{ input: {
              startAdornment: <InputAdornment position="start"><LoginIcon icon="password" /></InputAdornment>,
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    type="button"
                    size="small"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((previous) => !previous)}
                    disabled={submitting}
                  >
                    <LoginIcon icon={showPassword ? 'hide' : 'show'} />
                  </IconButton>
                </InputAdornment>
              ),
            } }}
            sx={inputStyles}
          />
        </Stack>
        <FormControlLabel
          control={<Checkbox size="small" name="rememberMe" checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)} />}
          label="Remember me"
          sx={{ '& .MuiFormControlLabel-label': { fontSize: '0.875rem' }, '& .MuiCheckbox-root': { py: 0 } }}
        />
        <Stack spacing={2}>
          <Button type="submit" variant="contained" loading={submitting} sx={{ minHeight: 42 }}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
          <Button variant="outlined" disabled sx={{ minHeight: 42 }}>Request access</Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
