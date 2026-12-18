import React, { useEffect, useId, useRef, useState } from 'react';
import { PageTitle } from '../components/PageTitle';
import { useFitHeading, useHeadingFontLoaded } from '../hooks/useHeadingFont';

type FormPhase = 'form' | 'fading-out' | 'flying' | 'sent' | 'fading-in';

interface FieldErrors {
  name?: boolean;
  contact?: boolean;
  message?: boolean;
}

const MANILA_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function isManilaOpenNow(now: Date = new Date()): boolean {
  const parts = MANILA_FORMATTER.formatToParts(now);
  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? '';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

  if (weekday === 'Sun') return false;
  const totalMinutes = hour * 60 + minute;
  return totalMinutes >= 10 * 60 && totalMinutes < 19 * 60;
}

function quadBezierPoint(
  t: number,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number }
) {
  const mt = 1 - t;
  const x = mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x;
  const y = mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y;
  const dx = 2 * mt * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const dy = 2 * mt * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  return { x, y, angle };
}

function PaperPlaneFlight({ onComplete }: { onComplete: () => void }) {
  const maskId = useId();
  const [progress, setProgress] = useState(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let rafId = 0;
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const raw = Math.min(1, Math.max(0, (now - start) / duration));
      setProgress(raw);
      if (raw < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onCompleteRef.current();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // ease-in-out quadratic
  const t =
    progress < 0.5
      ? 2 * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 2) / 2;

  const p0 = { x: 16, y: 292 };
  const p1 = { x: 190, y: 228 };
  const p2 = { x: 416, y: -14 };
  const plane = quadBezierPoint(t, p0, p1, p2);
  const trailOpacity = progress > 0.55 ? Math.max(0, 1 - (progress - 0.55) / 0.45) : 1;

  return (
    <div
      aria-hidden="true"
      className="w-full min-h-[360px] flex items-center justify-center overflow-hidden"
    >
      <svg
        viewBox="0 0 400 320"
        className="w-full h-[320px] sm:h-[360px] overflow-visible"
      >
        <defs>
          <mask id={maskId}>
            <path
              d="M 16 292 Q 190 228 416 -14"
              fill="none"
              stroke="white"
              strokeWidth="4"
              pathLength={1000}
              strokeDasharray={1000}
              strokeDashoffset={1000 * (1 - t)}
            />
          </mask>
        </defs>

        {/* Dotted trail */}
        <path
          d="M 16 292 Q 190 228 416 -14"
          fill="none"
          stroke="#111111"
          strokeWidth="1"
          strokeDasharray="3 5"
          mask={`url(#${maskId})`}
          opacity={trailOpacity}
        />

        {/* 1px ink outline paper plane, no fill */}
        <g transform={`translate(${plane.x}, ${plane.y}) rotate(${plane.angle})`}>
          <path
            d="M -14 -7 L 14 0 L -14 7 L -8 0 Z"
            fill="none"
            stroke="#111111"
            strokeWidth="1"
            strokeLinejoin="miter"
          />
          <line
            x1="-8"
            y1="0"
            x2="14"
            y2="0"
            stroke="#111111"
            strokeWidth="1"
          />
        </g>
      </svg>
    </div>
  );
}

export function ContactPage() {
  const fontLoaded = useHeadingFontLoaded();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [submittedFirstName, setSubmittedFirstName] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [phase, setPhase] = useState<FormPhase>('form');
  const [isOpenNow, setIsOpenNow] = useState<boolean>(() => isManilaOpenNow());

  const nameRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const sentHeadingRef = useRef<HTMLHeadingElement>(null);
  const timersRef = useRef<number[]>([]);

  useFitHeading(sentHeadingRef, fontLoaded, phase);

  useEffect(() => {
    const updateStatus = () => setIsOpenNow(isManilaOpenNow());
    updateStatus();
    const intervalId = window.setInterval(updateStatus, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const nextErrors: FieldErrors = {
      name: !name.trim(),
      contact: !contact.trim(),
      message: !message.trim(),
    };

    if (nextErrors.name || nextErrors.contact || nextErrors.message) {
      setErrors(nextErrors);
      if (nextErrors.name) {
        nameRef.current?.focus();
      } else if (nextErrors.contact) {
        contactRef.current?.focus();
      } else if (nextErrors.message) {
        messageRef.current?.focus();
      }
      return;
    }

    setErrors({});
    const firstWord = name.trim().split(/\s+/)[0] ?? '';
    setSubmittedFirstName(firstWord);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    clearTimers();

    if (prefersReduced) {
      setPhase('sent');
      return;
    }

    setPhase('fading-out');
    const tId = window.setTimeout(() => {
      setPhase('flying');
    }, 250);
    timersRef.current.push(tId);
  };

  const handleSendAnother = () => {
    clearTimers();
    setName('');
    setContact('');
    setMessage('');
    setErrors({});
    setSubmittedFirstName('');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase('form');
      return;
    }

    setPhase('fading-in');
    const tId = window.setTimeout(() => {
      setPhase('form');
    }, 250);
    timersRef.current.push(tId);
  };

  const replyText = submittedFirstName
    ? `Thanks, ${submittedFirstName}. A small, serious carpenter has your message and is reading it with a pencil behind their ear. Expect a reply within two working days.`
    : 'Thanks. A small, serious carpenter has your message and is reading it with a pencil behind their ear. Expect a reply within two working days.';
  const replyWords = replyText.split(' ');

  return (
    <main className="flex-1 w-full bg-[#FFE14D] text-[#111111] px-[8%] pt-24 sm:pt-28 pb-[96px]">
      <PageTitle className="mb-12 sm:mb-16">CONTACT</PageTitle>

      <div className="grid grid-cols-1 lg:grid-cols-[55fr_45fr] gap-y-14 lg:gap-x-[8%] items-start">
        {/* Left 55%: Message form / flight / confirmation */}
        <section aria-label="Message form" className="w-full min-h-[360px]">
          {phase === 'flying' ? (
            <PaperPlaneFlight onComplete={() => setPhase('sent')} />
          ) : phase === 'sent' ? (
            <div className="py-2">
              <h2
                ref={sentHeadingRef}
                style={{ visibility: fontLoaded ? 'visible' : 'hidden' }}
                className="font-heading font-normal uppercase text-[clamp(28px,4vw,56px)] leading-[1.0] text-[#111111]"
              >
                <span
                  className="inline-block animate-contact-word"
                  style={{ animationDelay: '0ms' }}
                >
                  SENT.
                </span>
              </h2>

              <p className="font-mono text-[16px] leading-[1.6] text-[#111111] max-w-[46ch] mt-6">
                {replyWords.map((word, idx) => (
                  <React.Fragment key={`${idx}-${word}`}>
                    <span
                      className="inline-block animate-contact-word"
                      style={{ animationDelay: `${(idx + 1) * 70}ms` }}
                    >
                      {word}
                    </span>
                    {idx < replyWords.length - 1 ? ' ' : ''}
                  </React.Fragment>
                ))}
              </p>

              <button
                type="button"
                onClick={handleSendAnother}
                className="mt-8 w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-none bg-[#111111] text-[#FFE14D] px-[32px] py-[16px] font-mono uppercase tracking-[0.04em] text-[12px] leading-none hover:bg-[#E8432E] hover:text-white transition-colors duration-200 cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
              >
                SEND ANOTHER
              </button>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={handleSubmit}
              className={`space-y-8 transition-opacity duration-[250ms] ease-out motion-reduce:transition-none ${
                phase === 'fading-out'
                  ? 'opacity-0 pointer-events-none'
                  : phase === 'fading-in'
                  ? 'animate-furniture-fade'
                  : 'opacity-100'
              }`}
            >
              <div>
                <label
                  htmlFor="contact-name"
                  className="block font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] mb-1"
                >
                  NAME
                </label>
                <input
                  ref={nameRef}
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  aria-invalid={Boolean(errors.name)}
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (errors.name && val.trim()) {
                      setErrors((prev) => ({ ...prev, name: false }));
                    }
                  }}
                  className={`w-full rounded-none bg-transparent border-0 ${
                    errors.name
                      ? 'border-b border-[#E8432E]'
                      : 'border-b border-[#111111]'
                  } px-0 py-[14px] font-mono text-[16px] leading-[1.4] text-[#111111] focus:outline-none focus:border-b-2 focus:border-[#E8432E]`}
                />
                {errors.name && (
                  <p className="font-mono text-[12px] text-[#E8432E] mt-2">
                    Please fill this in.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-info"
                  className="block font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] mb-1"
                >
                  PHONE OR EMAIL
                </label>
                <input
                  ref={contactRef}
                  id="contact-info"
                  name="contact"
                  type="text"
                  required
                  aria-invalid={Boolean(errors.contact)}
                  value={contact}
                  onChange={(e) => {
                    const val = e.target.value;
                    setContact(val);
                    if (errors.contact && val.trim()) {
                      setErrors((prev) => ({ ...prev, contact: false }));
                    }
                  }}
                  className={`w-full rounded-none bg-transparent border-0 ${
                    errors.contact
                      ? 'border-b border-[#E8432E]'
                      : 'border-b border-[#111111]'
                  } px-0 py-[14px] font-mono text-[16px] leading-[1.4] text-[#111111] focus:outline-none focus:border-b-2 focus:border-[#E8432E]`}
                />
                {errors.contact && (
                  <p className="font-mono text-[12px] text-[#E8432E] mt-2">
                    Please fill this in.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] mb-1"
                >
                  MESSAGE
                </label>
                <textarea
                  ref={messageRef}
                  id="contact-message"
                  name="message"
                  rows={4}
                  required
                  aria-invalid={Boolean(errors.message)}
                  value={message}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMessage(val);
                    if (errors.message && val.trim()) {
                      setErrors((prev) => ({ ...prev, message: false }));
                    }
                  }}
                  className={`w-full rounded-none bg-transparent border-0 ${
                    errors.message
                      ? 'border-b border-[#E8432E]'
                      : 'border-b border-[#111111]'
                  } px-0 py-[14px] font-mono text-[16px] leading-[1.45] text-[#111111] resize-y focus:outline-none focus:border-b-2 focus:border-[#E8432E]`}
                />
                {errors.message && (
                  <p className="font-mono text-[12px] text-[#E8432E] mt-2">
                    Please fill this in.
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-none bg-[#111111] text-[#FFE14D] px-[32px] py-[16px] font-mono uppercase tracking-[0.04em] text-[12px] leading-none hover:bg-[#E8432E] hover:text-white transition-colors duration-200 cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
              >
                SEND MESSAGE
              </button>
            </form>
          )}
        </section>

        {/* Right 45%: Details, Hours, Delivery Area */}
        <div className="w-full space-y-10">
          <section aria-label="Details">
            <p className="font-mono text-[14px] leading-[1.65] text-[#111111]">
              ETS-BRTS is an exhibition of furniture that behaves slightly strangely.
              Each piece is made once. Ask about delivery, assembly, or anything
              else you notice.
            </p>
          </section>

          <section aria-label="Hours" className="pt-8 border-t border-[#111111]">
            <p className="font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] mb-3">
              HOURS
            </p>
            <p className="font-mono text-[14px] leading-[1.6] text-[#111111]">
              Monday to Saturday, 10:00 to 19:00.
            </p>
            <p className="font-mono text-[14px] leading-[1.6] text-[#111111]">
              Closed on Sundays.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 font-mono uppercase tracking-[0.04em] text-[12px] leading-none">
              <span
                aria-hidden="true"
                className={`inline-block w-[8px] h-[8px] rounded-full ${
                  isOpenNow ? 'bg-[#2F6BFF]' : 'bg-[#E8432E]'
                }`}
              />
              <span className={isOpenNow ? 'text-[#2F6BFF]' : 'text-[#E8432E]'}>
                {isOpenNow ? 'OPEN NOW' : 'CLOSED'}
              </span>
            </div>
          </section>

          <section aria-label="Delivery area" className="pt-8 border-t border-[#111111]">
            <p className="font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] mb-3">
              DELIVERY AREA
            </p>
            <p className="font-mono text-[14px] leading-[1.6] text-[#111111]">
              Mula Batanes hanggang Jolo.
            </p>
          </section>
        </div>
      </div>

      {/* Bottom full-width SAY HELLO AT */}
      <section
        aria-label="Say hello"
        className="w-full mt-20 sm:mt-24 pt-10 border-t border-[#111111]"
      >
        <p className="font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] mb-4">
          SAY HELLO AT
        </p>
        <p className="font-mono text-[14px] leading-[1.6] text-[#111111] flex flex-wrap items-center gap-x-2 gap-y-1">
          <a
            href="mailto:beav@yahoo.com"
            className="inline-flex items-center min-h-[44px] underline underline-offset-4 decoration-1 hover:decoration-2 hover:text-[#E8432E] transition-colors focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
          >
            beav@yahoo.com
          </a>
          <span className="uppercase">OR</span>
          <a
            href="https://www.instagram.com/b34vi/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center min-h-[44px] underline underline-offset-4 decoration-1 hover:decoration-2 hover:text-[#E8432E] transition-colors focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
          >
            @b34vi
          </a>
        </p>
      </section>
    </main>
  );
}
