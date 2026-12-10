import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";
import api, { apiErrorMessage } from "../services/api";
import { Brand, Feedback } from "../components/Ui";

export default function AuthForm({ register = false }) {
  const { session, login } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();

  if (session) return <Navigate to={state?.from || "/projects"} replace />;

  async function submitCredentials(credentials) {
    if (register) {
      await api.post("/auth/register", credentials);
      navigate("/login", { replace: true, state: { registered: true, from: state?.from } });
    } else {
      await login(credentials);
      navigate(state?.from || "/projects", { replace: true });
    }
  }

  return <AuthFormView register={register} onSubmitCredentials={submitCredentials} />;
}

export function AuthFormView({ register = false, onSubmitCredentials, loginPath = "/login", registerPath = "/register" }) {
  const { state } = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const heading = register ? "Register" : "Log in";

  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    if (!email.trim() || !password || (register && !name.trim())) {
      setError("Complete all fields.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await onSubmitCredentials({
        ...(register && { name: name.trim() }),
        email: email.trim(),
        password,
      });
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand"><Brand /></div>
        <div className="auth-content">
          <h1 className="display-title">{register ? "Create your account" : "Log in"}</h1>
          {state?.registered && <Feedback tone="success">Account created. Log in to continue.</Feedback>}
          {error && <Feedback tone="error">{error}</Feedback>}
          <form onSubmit={submit}>
            <fieldset className="form-stack" disabled={loading}>
              {register && (
                <label>Name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required /></label>
              )}
              <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required /></label>
              <label>Password<input type="password" autoComplete={register ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
              <button type="submit" className="btn primary">{loading ? "Submitting…" : heading}</button>
            </fieldset>
          </form>
          <Link className="auth-link" to={register ? loginPath : registerPath} state={{ from: state?.from }}>
            {register ? "Log in" : "Create an account"}
          </Link>
        </div>
      </section>
    </main>
  );
}
