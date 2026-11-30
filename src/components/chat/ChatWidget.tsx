"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { site } from "@/data/site";

type ChatMessage = {
  id: number;
  role: "bot" | "user";
  text: string;
  link?: { label: string; href: string };
};

type Intent = {
  keywords: string[];
  answer: string;
  link?: { label: string; href: string };
};

const EMAIL = "hello@edeninteriors.com";

const INTENTS: Intent[] = [
  {
    keywords: ["human", "agent", "person", "someone", "team"],
    answer: "Of course — a studio team member can take over. Leave your details and we will reach out shortly.",
  },
  {
    keywords: ["service", "offer", "do you do", "what do you"],
    answer: "Four disciplines — Residential, Commercial, Hospitality and Specialist. Tell me your project type and I will point you to the right subpage.",
    link: { label: "All services", href: "/services" },
  },
  {
    keywords: ["price", "pricing", "cost", "budget", "quote", "how much", "fee"],
    answer: "Every project is quoted after a short consultation — scope, size and finishes drive the number. Share your brief and we will prepare a proper proposal.",
    link: { label: "Start your brief", href: "/contact" },
  },
  {
    keywords: ["process", "how it works", "steps", "approach", "timeline", "how long"],
    answer: "Brief, concept, design development, procurement, installation — one accountable team throughout. Timelines depend on scope; your proposal will pin down dates.",
    link: { label: "Our process", href: "/studio/process" },
  },
  {
    keywords: ["visit", "showroom", "location", "address", "office", "where"],
    answer: `410 Rue de la Commune, Montreal QC. Studio visits are by appointment, Monday to Friday.`,
    link: { label: "Contact the studio", href: "/contact" },
  },
  {
    keywords: ["project", "portfolio", "work", "example", "case stud"],
    answer: "Homes, hospitality and workplaces across Canada — each photographed in the light it was designed for.",
    link: { label: "Featured projects", href: "/projects" },
  },
  {
    keywords: ["book", "appointment", "consult", "call back", "call you", "reach out"],
    answer: "Happy to set that up — leave your details and a studio member will reach out within one working day.",
  },
];

const FALLBACK = "I can help with services, process, pricing or visiting the studio. For anything else, leave your details and a human will pick it up.";

const CHIPS = ["Services", "Process", "Visit us", "Talk to a human"] as const;

const INITIAL_MESSAGE: ChatMessage = {
  id: 0,
  role: "bot",
  text: "Hi — I’m Eden Assist. Ask me anything, or tap a topic below.",
};

function replyFor(input: string): Intent | undefined {
  const normalized = input.toLowerCase();
  return INTENTS.find((intent) => intent.keywords.some((keyword) => normalized.includes(keyword)));
}

/**
 * Floating concierge: fixed bottom-right FAB (always on, every route) opening
 * a compact chat panel. Answers come from a small curated knowledge base
 * (no backend, no keys); "Talk to a human" swaps the panel to a short inquiry
 * form that opens a prefilled email to the studio — the same no-provider
 * pattern the newsletter uses. Reduced-motion users get instant replies.
 */
export function ChatWidget() {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"chat" | "lead">("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(true);

  const [leadName, setLeadName] = useState("");
  const [leadContact, setLeadContact] = useState("");
  const [leadMessage, setLeadMessage] = useState("");
  const [leadSent, setLeadSent] = useState(false);

  const fabRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef(1);
  const timeoutRef = useRef<number | null>(null);

  const reducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const scrollToBottom = useCallback(() => {
    const node = messagesRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: reducedMotion() ? "auto" : "smooth" });
  }, []);

  const appendBot = useCallback((text: string, link?: ChatMessage["link"]) => {
    setMessages((current) => [...current, { id: counterRef.current++, role: "bot", text, link }]);
  }, []);

  const respondTo = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      setMessages((current) => [...current, { id: counterRef.current++, role: "user", text }]);
      setInput("");

      // Handoff requests skip the typing delay entirely.
      const normalized = text.toLowerCase();
      const wantsHuman = ["human", "agent", "person", "someone", "team", "talk to", "real"].some((k) =>
        normalized.includes(k),
      );
      if (wantsHuman) {
        setView("lead");
        return;
      }

      setTyping(true);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(
        () => {
          const intent = replyFor(text);
          if (intent) appendBot(intent.answer, intent.link);
          else appendBot(FALLBACK);
          setTyping(false);
        },
        reducedMotion() ? 150 : 750,
      );
    },
    [appendBot],
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  // Keep the latest message in view, and focus the input when the panel opens.
  useEffect(() => {
    scrollToBottom();
  }, [messages, typing, scrollToBottom]);

  useEffect(() => {
    if (open) {
      const focusTimer = window.setTimeout(() => inputRef.current?.focus(), reducedMotion() ? 0 : 220);
      return () => window.clearTimeout(focusTimer);
    }
    return undefined;
  }, [open]);

  // Escape closes and returns focus to the FAB.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        fabRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const sendLead = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = leadName.trim();
    const contact = leadContact.trim();
    const message = leadMessage.trim();
    if (!name || !contact || !message) return;
    const subject = `Website enquiry from ${name}`;
    const body = `${message}\n\n— ${name} (${contact})`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setLeadSent(true);
  };

  return (
    <div className="chat-widget">
      {/* Floating action button */}
      <button
        ref={fabRef}
        type="button"
        className="chat-fab"
        data-open={open ? "true" : "false"}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close chat" : "Open chat"}
        onClick={() =>
          setOpen((value) => {
            if (!value) setUnread(false);
            return !value;
          })
        }
      >
        <svg className="chat-fab__icon chat-fab__icon--chat" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 6.5A3.5 3.5 0 0 1 7.5 3h9A3.5 3.5 0 0 1 20 6.5v6a3.5 3.5 0 0 1-3.5 3.5H12l-4.6 4.1c-.9.8-2.4.2-2.4-1.2V15.6A3.5 3.5 0 0 1 4 12.5v-6Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
        <svg className="chat-fab__icon chat-fab__icon--close" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
        {unread && <span className="chat-fab__dot" aria-hidden="true" />}
      </button>

      {/* Panel */}
      <div
        id={panelId}
        className="chat-panel"
        role="dialog"
        aria-label="Chat with Eden Interiors"
        data-open={open ? "true" : "false"}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="chat-panel__header">
          <span className="chat-panel__mark" aria-hidden="true">E</span>
          <div className="chat-panel__titles">
            <span className="chat-panel__name">Eden Assist</span>
            <span className="chat-panel__status">
              <span className="chat-panel__status-dot" aria-hidden="true" />
              Ask us anything
            </span>
          </div>
          <button type="button" className="chat-panel__close" aria-label="Close chat" onClick={() => { setOpen(false); fabRef.current?.focus(); }}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {view === "chat" ? (
          <>
            <div className="chat-messages" ref={messagesRef} aria-live="polite" aria-label="Chat messages">
              {messages.map((message) => (
                <div key={message.id} className={`chat-bubble chat-bubble--${message.role}`}>
                  <p>{message.text}</p>
                  {message.link && (
                    <Link href={message.link.href} className="chat-bubble__link" onClick={() => setOpen(false)}>
                      {message.link.label}
                    </Link>
                  )}
                </div>
              ))}
              {typing && (
                <div className="chat-bubble chat-bubble--bot chat-bubble--typing" aria-hidden="true">
                  <span className="chat-typing__dot" />
                  <span className="chat-typing__dot" />
                  <span className="chat-typing__dot" />
                </div>
              )}
            </div>

            <div className="chat-chips" role="group" aria-label="Quick topics">
              {CHIPS.map((chip) =>
                chip === "Talk to a human" ? (
                  <button key={chip} type="button" className="chat-chip chat-chip--human" onClick={() => setView("lead")}>
                    {chip}
                  </button>
                ) : (
                  <button key={chip} type="button" className="chat-chip" onClick={() => respondTo(chip)}>
                    {chip}
                  </button>
                ),
              )}
            </div>

            <form className="chat-input-row" onSubmit={(event) => { event.preventDefault(); respondTo(input); }}>
              <label htmlFor="chat-input" className="sr-only">
                Type your message
              </label>
              <input
                id="chat-input"
                ref={inputRef}
                className="chat-input"
                type="text"
                placeholder="Type a message…"
                autoComplete="off"
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />
              <button type="submit" className="chat-send" aria-label="Send message" disabled={!input.trim()}>
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M6 18L18 6M18 6h-8M18 6v8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </form>
          </>
        ) : (
          <form className="chat-lead" onSubmit={sendLead}>
            {leadSent ? (
              <div className="chat-lead__done" role="status">
                <p className="chat-lead__done-title">Draft ready.</p>
                <p className="chat-lead__done-copy">
                  Hit send in your mail app. Nothing opened?{" "}
                  <a href={site.emailHref} className="chat-bubble__link">{EMAIL}</a>
                </p>
                <button type="button" className="chat-chip chat-chip--human" onClick={() => { setLeadSent(false); setView("chat"); }}>
                  Back to chat
                </button>
              </div>
            ) : (
              <>
                <p className="chat-lead__title">Talk to the studio</p>
                <input className="chat-lead__field" type="text" placeholder="Name" required value={leadName} onChange={(event) => setLeadName(event.target.value)} aria-label="Your name" />
                <input className="chat-lead__field" type="text" placeholder="Email or phone" required value={leadContact} onChange={(event) => setLeadContact(event.target.value)} aria-label="Email or phone" />
                <textarea className="chat-lead__field chat-lead__field--area" placeholder="What do you need?" rows={3} required value={leadMessage} onChange={(event) => setLeadMessage(event.target.value)} aria-label="What do you need?" />
                <button type="submit" className="chat-lead__submit">
                  Send enquiry
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M6 18L18 6M18 6h-8M18 6v8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button type="button" className="chat-lead__back" onClick={() => setView("chat")}>
                  Back to chat
                </button>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
