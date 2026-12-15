import { useState, type FormEvent } from 'react';
import { Button, Card, Field, Input, MessageBar, MessageBarBody, Text, Title2 } from '@fluentui/react-components';
import { PersonAddRegular, PersonRegular } from '@fluentui/react-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email || !password) { setError('Enter an email and password.'); return; }
    setLoading(true); setError(null);
    try { await login({ email, password }); navigate('/member'); } catch (caught) { setError(caught instanceof Error ? caught.message : 'Login failed.'); } finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <PersonRegular className="auth-icon" />
        <Title2>Sign in to Cedar Hill Library</Title2>
        {error && <MessageBar intent="error"><MessageBarBody>{error}</MessageBarBody></MessageBar>}
        <form className="auth-form" onSubmit={submit}>
          <Field label="Email" required><Input type="email" value={email} onChange={(_, data) => setEmail(data.value)} /></Field>
          <Field label="Password" required><Input type="password" value={password} onChange={(_, data) => setPassword(data.value)} /></Field>
          <Button type="submit" appearance="primary" disabled={loading}>{loading ? 'Signing in…' : 'Sign in to your account'}</Button>
          <Link to="/create-account"><Button appearance="secondary" icon={<PersonAddRegular />}>Create account</Button></Link>
        </form>
      </Card>
    </div>
  );
}

export function CreateAccountPage() {
  const { createAccount } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.includes('@') || password.length < 8) { setError('Use a name, valid email, and a password of at least 8 characters.'); return; }
    setLoading(true); setError(null);
    try { await createAccount({ name, email, password }); setSuccess(true); } catch (caught) { setError(caught instanceof Error ? caught.message : 'Account creation failed.'); } finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <PersonAddRegular className="auth-icon" />
        <Title2>Create a library account</Title2>
        {success ? (
          <div className="auth-success"><MessageBar intent="success"><MessageBarBody>Account created. You are now signed in.</MessageBarBody></MessageBar><Button appearance="primary" onClick={() => navigate('/member')}>Go to member home</Button></div>
        ) : (
          <>
            {error && <MessageBar intent="error"><MessageBarBody>{error}</MessageBarBody></MessageBar>}
            <form className="auth-form" onSubmit={submit}>
              <Field label="Full name" required><Input value={name} onChange={(_, data) => setName(data.value)} /></Field>
              <Field label="Email" required validationState={email && !email.includes('@') ? 'warning' : 'none'} validationMessage="Enter a valid email address"><Input type="email" value={email} onChange={(_, data) => setEmail(data.value)} /></Field>
              <Field label="Password" required validationState={password && password.length < 8 ? 'warning' : 'none'} validationMessage="Use at least 8 characters"><Input type="password" value={password} onChange={(_, data) => setPassword(data.value)} /></Field>
              <Button type="submit" appearance="primary" disabled={loading}>{loading ? 'Creating account…' : 'Create library account'}</Button>
              <Text align="center"><Link to="/login">Back to sign in</Link></Text>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}
