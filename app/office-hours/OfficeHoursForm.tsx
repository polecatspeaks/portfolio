'use client';

import { useState, type FormEvent } from 'react';
import { LIMITS, validateApplication, type Application } from '../../lib/office-hours';
import styles from './page.module.css';

type Errors = Partial<Record<keyof Application, string>>;
type Status = 'idle' | 'sending' | 'sent' | 'error';

export default function OfficeHoursForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const check = validateApplication(data);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setStatus('sending');
    try {
      const res = await fetch('/api/office-hours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus('sent');
        return;
      }
      if (body.errors) setErrors(body.errors);
      setMessage(body.error ?? 'Something went wrong. Please try again.');
      setStatus('error');
    } catch {
      setMessage('Could not reach the server. Please try again.');
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <p role="status" className={styles.sent}>
        Got it, thanks. I&apos;ll get back to you by email.
      </p>
    );
  }

  const describedBy = (k: keyof Application) => (errors[k] ? `${k}-error` : undefined);
  const err = (k: keyof Application) =>
    errors[k] ? (
      <p id={`${k}-error`} className={styles.error}>
        {errors[k]}
      </p>
    ) : null;

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <label htmlFor="name">Name</label>
      <input id="name" name="name" autoComplete="name" required maxLength={LIMITS.name}
        aria-invalid={!!errors.name} aria-describedby={describedBy('name')} />
      {err('name')}

      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required maxLength={LIMITS.email}
        aria-invalid={!!errors.email} aria-describedby={describedBy('email')} />
      {err('email')}

      <label htmlFor="area">Domain / area of interest</label>
      <input id="area" name="area" required maxLength={LIMITS.area} placeholder="e.g. cloud, MLOps, backend"
        aria-invalid={!!errors.area} aria-describedby={describedBy('area')} />
      {err('area')}

      <label htmlFor="goals">What are you hoping to get out of it?</label>
      <textarea id="goals" name="goals" rows={6} required maxLength={LIMITS.goals}
        aria-invalid={!!errors.goals} aria-describedby={describedBy('goals')} />
      {err('goals')}

      {/* Honeypot: hidden from people and screen readers, bots fill it in. */}
      <div className={styles.hp} aria-hidden="true">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" className={styles.button} disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : 'Apply'}
      </button>
      {status === 'error' ? (
        <p role="alert" className={styles.error}>
          {message}
        </p>
      ) : null}
      <p className={styles.privacy}>
        This goes straight to my inbox. It isn&apos;t stored on this site or used for anything
        else.
      </p>
    </form>
  );
}
