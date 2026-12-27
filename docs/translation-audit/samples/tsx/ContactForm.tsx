import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FormState = { name: string; email: string; message: string };
type Errors = Partial<Record<keyof FormState, string>>;

const empty: FormState = { name: "", email: "", message: "" };

export function ContactForm({ onSent, className }: { onSent?: () => void; className?: string }) {
  const [form, setForm] = useState<FormState>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = (): boolean => {
    const next: Errors = {};
    if (!form.name.trim()) next.name = "Please enter your name";
    if (!/\S+@\S+/.test(form.email)) next.email = "That email looks wrong";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;
    setSending(true);
    try {
      const res = await fetch("/api/contact", { method: "POST", body: JSON.stringify(form) });
      if (!res.ok) throw new Error("Could not send");
      setForm(empty);
      onSent?.();
      navigate("/thanks");
    } catch (err) {
      setErrors({ message: err instanceof Error ? err.message : "Unknown error" });
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-4 max-w-md", className)}>
      <label htmlFor="name" className="text-sm font-medium">Name</label>
      <input id="name" name="name" value={form.name} onChange={handleChange} className="w-full rounded border px-3 py-2" />
      {errors.name && <p className="text-red-500 text-sm">{errors.name}</p>}
      <label htmlFor="message">Message</label>
      <textarea id="message" name="message" rows={5} value={form.message} onChange={handleChange} />
      <select name="topic" defaultValue="sales">
        <option value="sales">Sales</option>
        <option value="support">Support</option>
      </select>
      <Button type="submit" disabled={sending} variant="outline">
        {sending ? "Sending..." : "Send"}
      </Button>
      <Link to="/">Back home</Link>
    </form>
  );
}
