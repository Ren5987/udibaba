import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { postJson, ROLE_HOME } from "./authClient";

const ROLES = [
  ["customer", "I am a customer", "Buy products"],
  ["retailer", "I am a retailer", "Sell products"],
  ["manufacturer", "I am a manufacturer", "Sell products"],
  ["wholesaler", "I am a wholesaler", "Sell products"],
];

export default function ChooseRole() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function choose(role) {
    setBusy(true);
    setError("");
    try {
      const { token } = await postJson("/api/auth/role", { role });
      localStorage.setItem("token", token);
      navigate(ROLE_HOME[role], { replace: true });
    } catch {
      setError("We couldn't save your choice. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <h1>How will you use Udibaba?</h1>
      {ROLES.map(([role, title, subtitle]) => (
        <button key={role} className="auth-option" disabled={busy} onClick={() => choose(role)}>
          <strong>{title}</strong>
          <span>{subtitle}</span>
        </button>
      ))}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}