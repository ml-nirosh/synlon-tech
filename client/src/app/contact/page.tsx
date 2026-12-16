"use client";

// Support & Contact page (/contact) showing live showroom details, WhatsApp button,
// and a message form that saves directly to the Admin Console Messages inbox.

import { AlertCircle, CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { useSettingsStore } from "@/store/useSettingsStore";

export default function ContactPage() {
  const settings = useSettingsStore((s) => s.settings);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSent(false);
    try {
      await apiRequest("/messages", {
        method: "POST",
        body: {
          name,
          email,
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          ...(subject.trim() ? { subject: subject.trim() } : {}),
          message,
        },
      });
      setSent(true);
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not send message");
    } finally {
      setSubmitting(false);
    }
  }

  const cleanWhatsapp = settings.whatsappNumber
    ? settings.whatsappNumber.replace(/[^0-9]/g, "")
    : null;

  return (
    <div className="space-y-10">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold tracking-[0.22em] text-sky-400 uppercase">Support</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">
          Contact {settings.storeName}
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Send us a message directly - our admin team receives it instantly in the dashboard inbox.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="vision-glass space-y-5 rounded-3xl p-6">
            <span className="rounded-full bg-blue-500/20 px-3 py-1 text-[11px] font-bold text-sky-300 ring-1 ring-blue-400/30">
              Showroom &amp; Contact Details
            </span>
            <h2 className="text-xl font-black text-white">{settings.storeName} Store</h2>
            <ul className="space-y-3.5 text-xs text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>{settings.openingHours}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>{settings.phone}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>{settings.email}</span>
              </li>
            </ul>

            {cleanWhatsapp && (
              <a
                href={"https://wa.me/" + cleanWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500/20 px-5 py-3 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/35 transition-colors hover:bg-emerald-500 hover:text-white"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Chat on WhatsApp</span>
              </a>
            )}
          </div>
        </div>

        <div className="vision-glass rounded-3xl p-6 sm:p-8 lg:col-span-7">
          <h2 className="text-xl font-bold text-white">Send a Message</h2>
          {sent && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Message sent! Our support team will get back to you shortly.</span>
            </div>
          )}
          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-300 ring-1 ring-rose-500/30">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-200">Your Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Phone (optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Subject (optional)
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Order inquiry, warranty, stock..."
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Message *</label>
              <textarea
                required
                minLength={5}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we help?"
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="vision-btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs font-bold text-white disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? "Sending..." : "Send Message"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}