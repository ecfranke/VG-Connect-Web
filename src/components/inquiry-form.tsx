"use client"

import Link from "next/link"
import { useActionState, useEffect, useRef, useState } from "react"
import clsx from "clsx"

import type { InquiryState } from "@/actions/inquiry"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { submitInquiry } from "@/actions/inquiry"

type Props = {
  locale: Locale
  d: Pick<Dictionary, "form">
  token: string
  type: "MOBILE" | "INTERNET" | "GENERAL"
  planId?: string
  dealTitle?: string
}

export function InquiryForm({ locale, d, token, type, planId, dealTitle }: Props) {
  const t = d.form
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, { status: "idle" })
  const [contact, setContact] = useState<"phone" | "text" | "email">("phone")
  const summaryRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLHeadingElement>(null)

  const values = state.status === "error" ? (state.values ?? {}) : {}
  const formKey = state.status === "error" ? JSON.stringify(values) + (state.fields ?? []).join() : "init"
  useEffect(() => {
    const c = values.preferredContact
    if (c === "phone" || c === "text" || c === "email") setContact(c)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formKey])

  const bad = new Set(state.status === "error" && state.error === "fields" ? state.fields ?? [] : [])
  // Email is required when "Email" is the chosen contact method
  const emailMsg = bad.has("email") && contact === "email" ? t.errors.emailRequired : t.errors.email

  useEffect(() => {
    if (state.status === "error") summaryRef.current?.focus()
    if (state.status === "success") successRef.current?.focus()
  }, [state])

  if (state.status === "success") {
    return (
      <div className="rounded-[18px] bg-[var(--tile)] p-8 md:p-12" aria-live="polite">
        <svg viewBox="0 0 56 56" className="size-14 text-[var(--success)]" aria-hidden>
          <circle cx="28" cy="28" r="26" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <path d="m17 29 7.5 7.5L39.5 21" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h2 ref={successRef} tabIndex={-1} className="type-title mt-6 outline-none">
          {t.successTitle}
        </h2>
        <p className="mt-3 text-[17px] text-[var(--text-2)]">{t.successBody}</p>
        <p className="mt-4">
          <span className="sr-only">{t.reference}: </span>
          <span className="inline-block rounded-xl bg-[var(--bg-alt)] px-4 py-2 font-mono text-[21px] font-semibold tracking-wider">
            {state.reference}
          </span>
        </p>
        <h3 className="mt-10 text-[17px] font-semibold">{t.nextTitle}</h3>
        <ol className="mt-3 grid gap-3">
          {t.nextSteps.map((step, i) => (
            <li key={step} className="flex gap-3 text-[17px]">
              <span
                aria-hidden
                className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--text)] text-[12px] font-semibold text-[var(--bg)]"
              >
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <Link href={`/${locale}`} className="link-arrow mt-10 text-[17px]">
          {t.backHome}
        </Link>
      </div>
    )
  }

  return (
    <form key={formKey} action={action} noValidate className="grid gap-10" aria-describedby="form-privacy">
      <input type="hidden" name="t" value={token} />
      <input type="hidden" name="type" value={type} />
      {planId && <input type="hidden" name="planId" value={planId} />}
      {dealTitle && <input type="hidden" name="dealTitle" value={dealTitle} />}
      <input type="hidden" name="preferredLanguage" value={locale} />
      {/* Honeypot — hidden from people and assistive tech */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.status === "error" && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_6%,transparent)] px-5 py-4 text-[17px] outline-none"
        >
          {state.error === "rate"
            ? t.errors.rate
            : state.error === "fields"
              ? t.errors.fixBelow
              : t.errors.generic}
        </div>
      )}

      <fieldset className="grid gap-3">
        <legend className="type-eyebrow mb-4">{t.sectionYou}</legend>
        <Field name="name" defaultValue={values.name} label={t.name} autoComplete="name" required error={bad.has("name") ? t.errors.name : undefined} />
        <Field
          name="phone"
          defaultValue={values.phone}
          label={t.phone}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required
          error={bad.has("phone") ? t.errors.phone : undefined}
        />
        <Field
          name="email"
          defaultValue={values.email}
          label={contact === "email" ? t.email : `${t.email} (${t.optional})`}
          type="email"
          inputMode="email"
          autoComplete="email"
          required={contact === "email"}
          error={bad.has("email") ? emailMsg : undefined}
        />
        <Field
          name="postalCode"
          defaultValue={values.postalCode}
          label={`${t.postal} (${t.optional})`}
          autoComplete="postal-code"
          maxLength={7}
          hint={t.postalHint}
          className="uppercase"
          error={bad.has("postalCode") ? t.errors.postal : undefined}
        />
      </fieldset>

      <fieldset className="grid gap-6">
        <legend className="type-eyebrow mb-4">{t.sectionReach}</legend>

        <div role="radiogroup" aria-label={t.contactBy} className="grid grid-cols-3 gap-3">
          {(
            [
              ["phone", t.byPhone],
              ["text", t.byText],
              ["email", t.byEmail],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={clsx(
                "relative grid min-h-14 cursor-pointer place-items-center rounded-xl px-2 text-center text-[14px] transition-shadow md:text-[17px]",
                "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]",
                contact === value
                  ? "shadow-[inset_0_0_0_2px_var(--action)]"
                  : "shadow-[inset_0_0_0_1px_var(--border)] hover:shadow-[inset_0_0_0_1px_var(--text-2)]"
              )}
            >
              <input
                type="radio"
                name="preferredContact"
                value={value}
                checked={contact === value}
                onChange={() => setContact(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>

        <div className="grid gap-2">
          <label htmlFor="bestTime" className="text-[14px] text-[var(--text-2)]">
            {t.bestTime}
          </label>
          <div className="relative">
            <select
              id="bestTime"
              name="bestTime"
              defaultValue={values.bestTime || "any"}
              className="h-14 w-full appearance-none rounded-xl bg-[var(--tile)] px-4 text-[17px] shadow-[inset_0_0_0_1px_var(--border)] focus:shadow-[inset_0_0_0_2px_var(--action)] focus:outline-none"
            >
              {(Object.keys(t.times) as (keyof typeof t.times)[]).map((k) => (
                <option key={k} value={k}>
                  {t.times[k]}
                </option>
              ))}
            </select>
            <svg viewBox="0 0 10 6" className="pointer-events-none absolute end-4 top-1/2 size-3 -translate-y-1/2 text-[var(--text-2)]" aria-hidden>
              <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="grid gap-2">
          <label htmlFor="message" className="text-[14px] text-[var(--text-2)]">
            {t.message} ({t.optional})
          </label>
          <textarea
            id="message"
            name="message"
            rows={4}
            maxLength={1000}
            defaultValue={values.message}
            placeholder={t.messagePlaceholder}
            className="w-full resize-y rounded-xl bg-[var(--tile)] px-4 py-3.5 text-[17px] shadow-[inset_0_0_0_1px_var(--border)] placeholder:text-[var(--text-2)] focus:shadow-[inset_0_0_0_2px_var(--action)] focus:outline-none"
          />
        </div>

        <div className="grid gap-1.5">
          <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-[1.43]">
            <input
              type="checkbox"
              name="consent"
              defaultChecked={values.consent === "on"}
              required
              aria-invalid={bad.has("consent") || undefined}
              aria-describedby={bad.has("consent") ? "consent-error" : undefined}
              className="mt-0.5 size-5 shrink-0 accent-[var(--action)]"
            />
            <span>{t.consent}</span>
          </label>
          {bad.has("consent") && (
            <p id="consent-error" className="ps-8 text-[14px] text-[var(--danger)]">
              {t.errors.consent}
            </p>
          )}
        </div>
      </fieldset>

      <div className="grid gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary w-full !min-h-14 disabled:opacity-60 sm:w-auto sm:justify-self-start sm:!px-10">
          {pending ? t.submitting : t.submit}
        </button>
        <p id="form-privacy" className="flex items-center gap-2 text-[12px] text-[var(--text-2)]">
          <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" aria-hidden>
            <path
              d="M4.5 7V5.2a3.5 3.5 0 0 1 7 0V7M3.5 7h9v7h-9z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </svg>
          {t.privacy}
        </p>
      </div>
    </form>
  )
}

/** Apple-style text field: the label sits inside and floats up when filled. */
function Field({
  name,
  label,
  error,
  hint,
  className,
  ...input
}: {
  name: string
  label: string
  error?: string
  hint?: string
  className?: string
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `f-${name}`
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined
  return (
    <div className="grid gap-1.5">
      <div className="relative">
        <input
          id={id}
          name={name}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={clsx(
            "peer h-14 w-full rounded-xl bg-[var(--tile)] px-4 pb-1.5 pt-6 text-[17px] focus:outline-none",
            error
              ? "shadow-[inset_0_0_0_2px_var(--danger)]"
              : "shadow-[inset_0_0_0_1px_var(--border)] focus:shadow-[inset_0_0_0_2px_var(--action)]",
            className
          )}
          {...input}
        />
        <label
          htmlFor={id}
          className={clsx(
            "pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[17px] text-[var(--text-2)] transition-all duration-150",
            "peer-focus:top-[15px] peer-focus:text-[12px] peer-[:not(:placeholder-shown)]:top-[15px] peer-[:not(:placeholder-shown)]:text-[12px]"
          )}
        >
          {label}
        </label>
      </div>
      {error && (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-[14px] text-[var(--danger)]">
          <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" aria-hidden>
            <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M8 4.5v4.2M8 11v.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="ps-1 text-[12px] text-[var(--text-2)]">
          {hint}
        </p>
      )}
    </div>
  )
}
