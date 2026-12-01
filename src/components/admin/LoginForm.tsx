"use client";

import {useState} from "react";

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const res = await fetch("/api/admin/login/", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({user: data.get("user"), password: data.get("password")})
    });
    setBusy(false);
    if (res.ok) {
      window.location.reload();
      return;
    }
    setError(res.status === 429 ? "Demasiados intentos. Espera 15 minutos." : "Usuario o contraseña incorrectos.");
  }

  return (
    <main className="admin-center">
      <form className="admin-card admin-login" onSubmit={onSubmit}>
        <h1>Alva · Administración</h1>
        <label>
          Usuario
          <input autoComplete="username" name="user" required />
        </label>
        <label>
          Contraseña
          <input autoComplete="current-password" name="password" required type="password" />
        </label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button className="admin-primary" disabled={busy} type="submit">
          {busy ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
