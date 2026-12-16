import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Input } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';

export const ForgotPasswordPage: React.FC = () => {
  const { showToast } = useToneCraft();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSubmitted(true);
    showToast('Demo password reset link generated', 'info');
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F8F6F2] px-4 py-8 text-[#252525] dark:bg-[#18181B] dark:text-[#F5F3EF] sm:px-6">
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8570B5] font-serif text-lg font-bold text-white">
            T
          </span>
          <span className="font-serif text-xl font-semibold">ToneCraft</span>
        </Link>

        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666666] transition hover:text-[#252525] dark:text-[#A1A1AA] dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
      </div>

      {/* Centered Reset Card */}
      <div className="mx-auto my-10 w-full max-w-md">
        <Card padding="lg" className="space-y-6">
          {!submitted ? (
            <>
              <div className="space-y-2">
                <Badge variant="violet">
                  <KeyRound className="h-3.5 w-3.5" />
                  Account Recovery
                </Badge>
                <h1 className="font-serif text-2xl font-semibold sm:text-3xl">
                  Reset Your Password
                </h1>
                <p className="text-sm text-[#666666] dark:text-[#A1A1AA]">
                  Enter the email address associated with your ToneCraft studio
                  account to preview a password reset link.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@tonecraft.studio"
                  value={email}
                  error={error}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                />

                <Button type="submit" variant="primary" size="lg" fullWidth>
                  <Mail className="h-4 w-4" />
                  Send Reset Link
                </Button>
              </form>
            </>
          ) : (
            /* Demo Confirmation State */
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-6 w-6" />
              </div>

              <div className="space-y-1.5">
                <Badge variant="success">Demo Simulation</Badge>
                <h2 className="font-serif text-2xl font-semibold">
                  Check Your Inbox Preview
                </h2>
                <p className="text-sm text-[#666666] dark:text-[#A1A1AA]">
                  In a live deployment, a recovery link would be sent to{' '}
                  <span className="font-semibold text-[#252525] dark:text-[#F5F3EF]">
                    {email}
                  </span>
                  . You can return to sign in anytime using your demo credentials.
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  onClick={() => {
                    setSubmitted(false);
                    setEmail('');
                  }}
                >
                  Try Another Email
                </Button>
                <Link to="/login" className="w-full">
                  <Button type="button" variant="primary" fullWidth>
                    Return to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </Card>
      </div>

      <p className="text-center text-[11px] text-[#858585]">
        ToneCraft Frontend Demo · No external emails are dispatched.
      </p>
    </div>
  );
};