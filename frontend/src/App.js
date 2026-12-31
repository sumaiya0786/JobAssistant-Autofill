import "@/App.css";
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import Login from "@/pages/Login";
const Register = lazy(() => import("@/pages/Register"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Profile = lazy(() => import("@/pages/Profile"));
const Resume = lazy(() => import("@/pages/Resume"));
const JobAnalyzer = lazy(() => import("@/pages/JobAnalyzer"));
const Applications = lazy(() => import("@/pages/Applications"));
const SavedJobs = lazy(() => import("@/pages/SavedJobs"));
const ExtensionGuide = lazy(() => import("@/pages/ExtensionGuide"));

function Protected({ children }) {
  const { user, ready, sessionError, retrySession } = useAuth();
  if (sessionError) return <div className="min-h-screen grid place-content-center text-center gap-4 px-6"><p className="text-muted-foreground">{sessionError}</p><button className="rounded-md bg-primary px-4 py-2 text-primary-foreground" onClick={retrySession}>Retry connection</button></div>;
  if (!ready) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function Guest({ children }) {
  const { user, ready, sessionError, retrySession } = useAuth();
  if (sessionError) return <div className="min-h-screen grid place-content-center text-center gap-4 px-6"><p className="text-muted-foreground">{sessionError}</p><button className="rounded-md bg-primary px-4 py-2 text-primary-foreground" onClick={retrySession}>Retry connection</button></div>;
  if (!ready) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</div>;
  if (user) return <Navigate to="/" replace />;
  return children;
}

function App() {
  return (
    <div className="App grain">
      <BrowserRouter>
        <AuthProvider>
          <Suspense fallback={<div role="status" className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</div>}>
          <Routes>
            <Route path="/login" element={<Guest><Login /></Guest>} />
            <Route path="/register" element={<Guest><Register /></Guest>} />
            <Route path="/" element={<Protected><Dashboard /></Protected>} />
            <Route path="/profile" element={<Protected><Profile /></Protected>} />
            <Route path="/resume" element={<Protected><Resume /></Protected>} />
            <Route path="/analyze" element={<Protected><JobAnalyzer /></Protected>} />
            <Route path="/applications" element={<Protected><Applications /></Protected>} />
            <Route path="/saved" element={<Protected><SavedJobs /></Protected>} />
            <Route path="/extension" element={<Protected><ExtensionGuide /></Protected>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
          <Toaster position="top-right" richColors closeButton />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
