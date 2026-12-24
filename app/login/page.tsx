'use client';

import { FormEvent, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { signInWithEmployeeNumber } from '@/lib/auth/employeeLogin';
import styles from './login.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [employeeNumber, setEmployeeNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const touchPointerHandled = useRef(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    const { error: signInError } = await signInWithEmployeeNumber(employeeNumber.trim(), password.trim());
    if (signInError) {
      setError('Número de colaborador o contraseña incorrectos.');
      setLoading(false);
      return;
    }

    router.replace('/');
    router.refresh();
  }

  function togglePasswordVisibility() {
    setShowPassword(current => !current);
  }

  return (
    <main className={styles.page}>
      <form className={styles.card} onSubmit={handleSubmit}>
        <div className={styles.brandMark} aria-hidden="true">
          <Image src="/brand/logo-mi-credito-mark.png" alt="" width={62} height={62} priority />
        </div>
        <h1>Bienvenido</h1>
        <p className={styles.subtitle}>Inicia sesión para continuar.</p>

        <label className={styles.fieldLabel} htmlFor="employee-number">
          Número de colaborador
        </label>
        <div className={styles.inputShell}>
          <span className={`${styles.inputIcon} ${styles.userIcon}`} aria-hidden="true" />
          <input
            id="employee-number"
            required
            autoComplete="username"
            value={employeeNumber}
            onChange={event => setEmployeeNumber(event.target.value.toUpperCase())}
            placeholder="Ej. GER001"
          />
        </div>

        <label className={styles.fieldLabel} htmlFor="password">
          Contraseña
        </label>
        <div className={styles.inputShell}>
          <span className={`${styles.inputIcon} ${styles.passwordIcon}`} aria-hidden="true" />
          <input
            id="password"
            required
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="Ingresa tu contraseña"
          />
          <button
            className={styles.visibilityButton}
            type="button"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={showPassword}
            onPointerDown={event => {
              event.preventDefault();
              event.stopPropagation();
              touchPointerHandled.current = event.pointerType === 'touch';
              togglePasswordVisibility();
            }}
            onClick={event => {
              if (touchPointerHandled.current) {
                touchPointerHandled.current = false;
                return;
              }
              // Keep keyboard activation accessible without toggling pointer input twice.
              if (event.detail === 0) {
                togglePasswordVisibility();
              }
            }}
          >
            <svg className={styles.eyeIcon} viewBox="0 0 24 24" aria-hidden="true">
              {showPassword ? (
                <>
                  <path d="M3 3l18 18" />
                  <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                  <path d="M9.9 5.1A10.7 10.7 0 0 1 12 4.9c6.2 0 9.8 7.1 9.8 7.1a18.2 18.2 0 0 1-3.1 3.8" />
                  <path d="M6.2 6.2C3.7 8 2.2 12 2.2 12s3.6 7.1 9.8 7.1c1.1 0 2.2-.2 3.1-.5" />
                </>
              ) : (
                <>
                  <path d="M2.2 12S5.8 4.9 12 4.9 21.8 12 21.8 12 18.2 19.1 12 19.1 2.2 12 2.2 12Z" />
                  <circle cx="12" cy="12" r="2.6" />
                </>
              )}
            </svg>
          </button>
        </div>

        {error && <p className={styles.error} role="alert">{error}</p>}

        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? 'Validando…' : 'Iniciar sesión'}
          <span aria-hidden="true">→</span>
        </button>

        <div className={styles.secure}>
          <span>©MiCrédito2026</span>
        </div>
      </form>
    </main>
  );
}
