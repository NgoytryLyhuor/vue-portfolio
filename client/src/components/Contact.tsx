import { brand } from "@shared/brand.config";
import { mailHref, smsHref, telHref, waHref } from "@shared/pricing";
import { Mail, MessageCircle, MessageSquareText, Phone } from "lucide-react";

type Props = { tone?: "light" | "ink"; subject?: string; message?: string; className?: string };

/** Email / call / text / WhatsApp as plain links. */
export function ContactLinks({ tone = "ink", subject, message, className = "" }: Props) {
  const cls = tone === "light" ? "btn btn-glass" : "btn btn-line";
  const text = message ?? brand.contact.whatsappText;
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      <a className={cls} href={mailHref(subject, message)}>
        <Mail size={20} strokeWidth={1.6} /> Email
      </a>
      <a className={cls} href={telHref()}>
        <Phone size={20} strokeWidth={1.6} /> Call
      </a>
      <a className={cls} href={smsHref(text)}>
        <MessageSquareText size={20} strokeWidth={1.6} /> Text
      </a>
      <a className={cls} href={waHref(text)} target="_blank" rel="noreferrer">
        <MessageCircle size={20} strokeWidth={1.6} /> WhatsApp
      </a>
    </div>
  );
}

export function StudioLines({ tone = "ink" }: { tone?: "light" | "ink" }) {
  const S = brand.studio;
  const muted = tone === "light" ? "text-snow/75" : "text-slate/75";
  return (
    <div className={`space-y-1 ${muted}`}>
      <p>
        {S.street}, {S.city}, {S.state} {S.zip}
      </p>
      <p>{S.hours}</p>
      <p>
        <a className="underline decoration-1 underline-offset-4" href={mailHref()}>
          {brand.contact.email}
        </a>{" "}
        ·{" "}
        <a className="underline decoration-1 underline-offset-4" href={telHref()}>
          {brand.contact.phoneDisplay}
        </a>
        {brand.social.map(s => (
          <span key={s.url}>
            {" "}
            ·{" "}
            <a className="underline decoration-1 underline-offset-4" href={s.url} target="_blank" rel="noreferrer">
              {s.label}
            </a>
          </span>
        ))}
      </p>
    </div>
  );
}
