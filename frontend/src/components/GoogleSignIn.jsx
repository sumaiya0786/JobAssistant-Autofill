import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import api, { apiError } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;
let gisPromise;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => { script.remove(); gisPromise = null; reject(new Error("Google sign-in could not load.")); };
      document.head.appendChild(script);
    });
  }
  return gisPromise;
}

export default function GoogleSignIn() {
  const mount = useRef(null);
  const callback = useRef(null);
  const busyRef = useRef(false);
  const [credential, setCredential] = useState(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const finish = async (token, existingPassword) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/auth/google", { credential: token, password: existingPassword }, { timeout: 60000 });
      setCredential(null);
      setPassword("");
      login(data.token, data.user);
      navigate("/", { replace: true });
    } catch (err) {
      if (err.response?.data?.code === "GOOGLE_LINK_REQUIRED") setCredential(token);
      setError(apiError(err));
      setPassword("");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  callback.current = result => { if (result?.credential) finish(result.credential); };

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    loadGoogle().then(() => {
      if (!active || !mount.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: response => { if (active) callback.current(response); },
      });
      window.google.accounts.id.renderButton(mount.current, {
        theme: "filled_black", size: "large", text: "continue_with",
        shape: "rectangular", width: Math.max(220, Math.min(400, mount.current.clientWidth)),
      });
    }).catch(() => { if (active) setError("Google sign-in is unavailable. You can still sign in with email."); });
    return () => { active = false; };
  }, []);

  if (!clientId) return null;
  return (
    <div className="mt-6">
      <div className="flex items-center gap-4 text-xs text-slate-400">
        <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
      </div>
      <div className="mt-5 flex w-full justify-center" ref={mount} />
      {busy && <p className="mt-3 text-center text-sm text-slate-400" role="status">Connecting securely…</p>}
      {error && <p className="mt-3 text-sm text-slate-300" role="alert">{error}</p>}
      {credential && <form className="mt-4 space-y-3" onSubmit={e => { e.preventDefault(); finish(credential, password); }}>
        <Label htmlFor="google-link-password">Existing JobAssist password</Label>
        <Input className="auth-input" id="google-link-password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
        <Button type="submit" disabled={busy} className="w-full">Connect Google account</Button>
        <Button type="button" disabled={busy} variant="ghost" className="w-full" onClick={() => {setCredential(null); setPassword(""); setError("");}}>Cancel</Button>
      </form>}
    </div>
  );
}
