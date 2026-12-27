import { createContext, useContext, useEffect, useState, lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useParams } from "react-router-dom";

interface AuthContextValue {
  user: { name: string } | null;
  signIn: (name: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AuthContextValue["user"]>(null);

  useEffect(() => {
    const saved = localStorage.getItem("user");
    if (saved) setUser(JSON.parse(saved));
  }, []);

  const signIn = async (name: string) => {
    localStorage.setItem("user", JSON.stringify({ name }));
    setUser({ name });
  };
  const signOut = () => {
    localStorage.removeItem("user");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, signIn, signOut }}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

const Settings = lazy(() => import("./Settings"));

function Protected() {
  const { user } = useAuth();
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function Profile() {
  const { id } = useParams<{ id: string }>();
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <h1>Hello, {user?.name}!</h1>
      <p>Profile #{id}</p>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? "Hide" : "Show"}</button>
      {open && (
        <ul>
          {["Email", "Password"].map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      )}
      <button type="button" onClick={signOut}>Sign out</button>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<div className="spinner" />}>
          <Routes>
            <Route element={<Protected />}>
              <Route path="/profile/:id" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
