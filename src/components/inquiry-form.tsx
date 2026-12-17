"use client"

import Link from "next/link"
import { useActionState, useEffect, useRef, useState } from "react"
import clsx from "clsx"

import type { InquiryState } from "@/actions/inquiry"
import type { Dictionary } from "@/lib/dictionary"
import type { Locale } from "@/lib/i18n"

import { submitInquiry } from "@/actions/inquiry"
import { CURRENT_CARRIERS } from "@/lib/current-carriers"

type Props = {
  locale: Locale
  d: Pick<Dictionary, "form">
  token: string
  type: "MOBILE" | "INTERNET" | "GENERAL"
  planId?: string
  dealTitle?: string
  /** Set for plan inquiries: decides which details we must collect */
  billing?: "PREPAID" | "POSTPAID"
  /** Opened from a staff link: pre-filled details and the terms to accept */
  link?: {
    token: string
    prefill: { firstName: string | null; lastName: string | null; phone: string | null; email: string | null }
    terms: string
  }
}

/** Luhn check, so a mistyped card number is caught before sending */
function luhnOk(d: string) {
  let sum = 0
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i])
    if (i % 2 === 1) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
  }
  return sum % 10 === 0
}

function todayIso() {
  const n = new Date()
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`
}

export function InquiryForm({ locale, d, token, type, planId, dealTitle, billing, link }: Props) {
  const t = d.form
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, { status: "idle" })
  const [contact, setContact] = useState<"phone" | "text" | "email">("phone")
  const [customerType, setCustomerType] = useState<"PERSONAL" | "BUSINESS">("PERSONAL")
  const [idOption, setIdOption] = useState<"DOMESTIC" | "FOREIGN">("DOMESTIC")
  const [idType, setIdType] = useState("DRIVERS_LICENCE")
  const provincialId = idType === "DRIVERS_LICENCE" || idType === "PROVINCIAL_PHOTO_ID"
  const [lineOption, setLineOption] = useState<"NEW" | "PORT">("NEW")
  const [simType, setSimType] = useState<"PHYSICAL" | "ESIM">("PHYSICAL")
  const [carrier, setCarrier] = useState("")
  const askLine = Boolean(billing) && type === "MOBILE"
  /** Card errors found in the browser (the number is never sent back to us) */
  const [cardBad, setCardBad] = useState<string[]>([])
  const summaryRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLHeadingElement>(null)

  const values = state.status === "error" ? (state.values ?? {}) : {}
  const formKey = state.status === "error" ? JSON.stringify(values) + (state.fields ?? []).join() : "init"
  useEffect(() => {
    const c = values.preferredContact
    if (c === "phone" || c === "text" || c === "email") setContact(c)
    if (values.customerType === "PERSONAL" || values.customerType === "BUSINESS") setCustomerType(values.customerType)
    if (values.idOption === "DOMESTIC" || values.idOption === "FOREIGN") setIdOption(values.idOption)
    if (values.idType) setIdType(values.idType)
    if (values.lineOption === "NEW" || values.lineOption === "PORT") setLineOption(values.lineOption)
    if (values.simType === "PHYSICAL" || values.simType === "ESIM") setSimType(values.simType)
    if (values.carrierChoice) setCarrier(values.carrierChoice)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formKey])

  const bad = new Set([...(state.status === "error" && state.error === "fields" ? state.fields ?? [] : []), ...cardBad])
  // Email is required for plan requests, and when "Email" is the contact method
  const emailMsg = billing ? t.errors.emailPlan : bad.has("email") && contact === "email" ? t.errors.emailRequired : t.errors.email
  const err = (name: string): string | undefined => {
    if (!bad.has(name)) return undefined
    const e = t.errors
    const map: Record<string, string> = {
      addressLine: e.address,
      city: e.city,
      province: e.province,
      postalCode: billing ? e.postalRequired : e.postal,
      birthDate: e.birthDate,
      idType: e.fixBelow,
      idNumber: e.idNumber,
      passportNumber: e.idNumber,
      visaNumber: e.idNumber,
      idExpiry: e.expiry,
      passportExpiry: e.expiry,
      visaExpiry: e.expiry,
      cardNumber: e.cardNumber,
      cardExpiry: e.cardExpiry,
      nationality: e.nationality,
      idRegion: e.idRegion,
      iccid: e.iccid,
      eid: e.eid,
      imei: e.imei,
      portNumber: e.portNumber,
      carrierChoice: e.currentCarrier,
      carrierOther: e.currentCarrier,
      accountNumber: e.accountNumber,
    }
    return map[name] ?? e.fixBelow
  }

  /** Check the card in the browser first, so nobody has to retype it */
  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    if (billing !== "POSTPAID" || idOption !== "DOMESTIC") return setCardBad([])
    const f = new FormData(ev.currentTarget)
    const num = String(f.get("cardNumber") ?? "").replace(/[\s-]/g, "")
    const exp = /^(0?[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})$/.exec(String(f.get("cardExpiry") ?? "").trim())
    const problems: string[] = []
    if (!/^\d{13,19}$/.test(num) || !luhnOk(num)) problems.push("cardNumber")
    if (!exp || `${exp[2].length === 2 ? `20${exp[2]}` : exp[2]}-${exp[1].padStart(2, "0")}` < todayIso().slice(0, 7)) problems.push("cardExpiry")
    setCardBad(problems)
    if (problems.length > 0) {
      ev.preventDefault()
      document.getElementById(`f-${problems[0]}`)?.focus()
    }
  }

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
    <form key={formKey} action={action} onSubmit={onSubmit} noValidate className="grid gap-10" aria-describedby="form-privacy">
      <input type="hidden" name="t" value={token} />
      <input type="hidden" name="type" value={type} />
      {planId && <input type="hidden" name="planId" value={planId} />}
      {link && <input type="hidden" name="linkToken" value={link.token} />}
      {dealTitle && <input type="hidden" name="dealTitle" value={dealTitle} />}
      <input type="hidden" name="preferredLanguage" value={locale} />
      {/* Honeypot — hidden from people and assistive tech. A made-up name and
          the password-manager opt-outs keep autofill from filling it. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          {t.trapLabel}
          <input
            type="text"
            name="vg_hp_7f3"
            tabIndex={-1}
            autoComplete="off"
            data-1p-ignore=""
            data-lpignore="true"
            data-bwignore=""
            data-form-type="other"
          />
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
              : state.error === "linkExpired"
                ? t.errors.linkExpired
                : t.errors.generic}
        </div>
      )}

      <fieldset className="grid gap-3">
        <legend className="type-eyebrow mb-4">{t.sectionYou}</legend>
        <Choice name="customerType" label={t.sectionYou} value={customerType} onChange={setCustomerType} options={t.customerTypes} />
        {customerType === "BUSINESS" && (
          <Field
            name="companyName"
            defaultValue={values.companyName}
            label={t.companyName}
            autoComplete="organization"
            required
            maxLength={120}
            error={bad.has("companyName") ? t.errors.companyName : undefined}
          />
        )}
        {/* Chinese: 姓 then 名; English: First then Last (in reading and tab order).
            Both are short, so they share a row on phones too */}
        <div className="grid grid-cols-2 items-start gap-3">
          {(locale === "zh" ? (["lastName", "firstName"] as const) : (["firstName", "lastName"] as const)).map((k) => (
            <Field
              key={k}
              name={k}
              defaultValue={values[k] ?? link?.prefill[k] ?? undefined}
              label={t[k]}
              autoComplete={k === "firstName" ? "given-name" : "family-name"}
              required
              maxLength={50}
              error={bad.has(k) ? t.errors[k] : undefined}
            />
          ))}
        </div>
        <Field
          name="phone"
          defaultValue={values.phone ?? link?.prefill.phone ?? undefined}
          label={t.phone}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required
          error={bad.has("phone") ? t.errors.phone : undefined}
        />
        <Field
          name="email"
          defaultValue={values.email ?? link?.prefill.email ?? undefined}
          label={billing || contact === "email" ? t.email : `${t.email} (${t.optional})`}
          type="email"
          inputMode="email"
          autoComplete="email"
          required={Boolean(billing) || contact === "email"}
          error={bad.has("email") ? emailMsg : undefined}
        />
        {!billing && (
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
        )}
      </fieldset>

      {billing && (
        <fieldset className="grid gap-3">
          <legend className="type-eyebrow mb-4">{t.sectionAddress}</legend>
          {billing === "PREPAID" && <p className="-mt-1 mb-1 text-[14px] text-[var(--text-2)]">{t.prepaidNote}</p>}
          <Field name="addressLine" defaultValue={values.addressLine} label={t.addressLine} autoComplete="address-line1" required maxLength={120} error={err("addressLine")} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field name="addressUnit" defaultValue={values.addressUnit} label={`${t.addressUnit} (${t.optional})`} autoComplete="address-line2" maxLength={20} />
            <Field name="city" defaultValue={values.city} label={t.city} autoComplete="address-level2" required maxLength={60} error={err("city")} />
          </div>
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <Select
              name="province"
              label={t.province}
              defaultValue={values.province || "ON"}
              autoComplete="address-level1"
              options={Object.entries(t.provinces).map(([value, label]) => ({ value, label }))}
              error={err("province")}
            />
            <Field
              name="postalCode"
              defaultValue={values.postalCode}
              label={t.postal}
              autoComplete="postal-code"
              required
              maxLength={7}
              className="uppercase"
              error={err("postalCode")}
            />
          </div>
        </fieldset>
      )}

      {askLine && (
        <fieldset className="grid gap-3">
          <legend className="type-eyebrow mb-4">{t.sectionLine}</legend>
          <Choice name="lineOption" label={t.sectionLine} value={lineOption} onChange={setLineOption} options={t.lineOptions} />

          {lineOption === "PORT" && (
            <div className="mt-3 grid gap-3">
              <Field
                name="portNumber"
                defaultValue={values.portNumber}
                label={t.portNumber}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                required
                maxLength={20}
                error={err("portNumber")}
              />
              <div className={clsx("grid items-start gap-3", carrier === "OTHER" && "sm:grid-cols-2")}>
                <Select
                  name="carrierChoice"
                  label={t.currentCarrier}
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  options={[
                    { value: "", label: t.choose },
                    ...CURRENT_CARRIERS.map((c) => ({ value: c.value, label: (locale === "zh" && c.zh) || c.value })),
                    { value: "OTHER", label: t.otherCarrier },
                  ]}
                  error={err("carrierChoice")}
                />
                {carrier === "OTHER" && (
                  <Field name="carrierOther" defaultValue={values.carrierOther} label={t.otherCarrierName} autoComplete="off" required maxLength={60} error={err("carrierOther")} />
                )}
              </div>
              <Field
                name="accountNumber"
                label={t.accountNumber}
                autoComplete="off"
                spellCheck={false}
                required
                maxLength={30}
                className="uppercase"
                hint={t.accountHint}
                error={err("accountNumber")}
              />
            </div>
          )}

          <div className="mt-3 grid gap-3">
            <p className="text-[14px] text-[var(--text-2)]">
              {t.simLabel}
            </p>
            <Choice name="simType" label={t.simLabel} value={simType} onChange={setSimType} options={t.simTypes} />
              {simType === "PHYSICAL" ? (
                <Field
                  name="iccid"
                  defaultValue={values.iccid}
                  label={`${t.iccid} (${t.optional})`}
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={24}
                  hint={t.iccidHint}
                  error={err("iccid")}
                />
              ) : (
                <>
                  <Field
                    name="eid"
                    defaultValue={values.eid}
                    label={t.eid}
                    inputMode="numeric"
                    autoComplete="off"
                    spellCheck={false}
                    required
                    maxLength={40}
                    error={err("eid")}
                  />
                  <Field
                    name="imei"
                    defaultValue={values.imei}
                    label={t.imei}
                    inputMode="numeric"
                    autoComplete="off"
                    spellCheck={false}
                    required
                    maxLength={20}
                    hint={t.esimHint}
                    error={err("imei")}
                  />
                </>
              )}
          </div>
        </fieldset>
      )}

      {billing === "POSTPAID" && (
        <fieldset className="grid gap-3">
          <legend className="type-eyebrow mb-2">{t.sectionId}</legend>
          <p className="mb-2 text-[14px] text-[var(--text-2)]">{t.idIntro}</p>
          <DateField name="birthDate" label={t.birthDate} defaultValue={values.birthDate} range="past" locale={locale} t={{ pickDate: t.pickDate, year: t.year, month: t.month, day: t.day }} error={err("birthDate")} />

          <div role="radiogroup" aria-label={t.sectionId} className="mt-3 grid grid-cols-2 gap-3">
            {(["DOMESTIC", "FOREIGN"] as const).map((value) => (
              <label
                key={value}
                className={clsx(
                  "relative grid min-h-14 cursor-pointer place-items-center rounded-xl px-3 py-2 text-center text-[15px] leading-[1.3] transition-shadow md:text-[17px]",
                  "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]",
                  idOption === value
                    ? "shadow-[inset_0_0_0_2px_var(--action)]"
                    : "shadow-[inset_0_0_0_1px_var(--border)] hover:shadow-[inset_0_0_0_1px_var(--text-2)]"
                )}
              >
                <input
                  type="radio"
                  name="idOption"
                  value={value}
                  checked={idOption === value}
                  onChange={() => {
                    setIdOption(value)
                    setCardBad([])
                  }}
                  className="sr-only"
                />
                {t.idOptions[value]}
              </label>
            ))}
          </div>

          {idOption === "DOMESTIC" ? (
            <div className="mt-3 grid gap-3">
              <div className={clsx("grid items-start gap-3", provincialId && "sm:grid-cols-2")}>
                <Select
                  name="idType"
                  label={t.idType}
                  value={idType}
                  onChange={(e) => setIdType(e.target.value)}
                  options={Object.entries(t.idTypes).map(([value, label]) => ({ value, label }))}
                  error={err("idType")}
                />
                {provincialId && (
                  <Select
                    name="idRegion"
                    label={t.idRegion}
                    defaultValue={values.idRegion || ""}
                    autoComplete="off"
                    options={[{ value: "", label: t.choose }, ...Object.entries(t.provinces).map(([value, label]) => ({ value, label }))]}
                    error={err("idRegion")}
                  />
                )}
              </div>
              <div className="grid items-start gap-3 sm:grid-cols-2">
                <Field name="idNumber" defaultValue={values.idNumber} label={t.idNumber} autoComplete="off" spellCheck={false} required maxLength={30} className="uppercase" error={err("idNumber")} />
                <DateField name="idExpiry" label={t.idExpiry} defaultValue={values.idExpiry} range="future" locale={locale} t={{ pickDate: t.pickDate, year: t.year, month: t.month, day: t.day }} error={err("idExpiry")} />
              </div>
              <div className="grid items-start gap-3 sm:grid-cols-2">
                <Field
                  name="cardNumber"
                  label={t.cardNumber}
                  inputMode="numeric"
                  autoComplete="cc-number"
                  spellCheck={false}
                  required
                  maxLength={23}
                  error={err("cardNumber")}
                />
                <Field
                  name="cardExpiry"
                  defaultValue={values.cardExpiry}
                  label={t.cardExpiry}
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  required
                  maxLength={7}
                  error={err("cardExpiry")}
                />
              </div>
            </div>
          ) : (
            <div className="mt-3 grid gap-3">
              <div className="grid items-start gap-3 sm:grid-cols-2">
                <Field name="passportNumber" defaultValue={values.passportNumber} label={t.passportNumber} autoComplete="off" spellCheck={false} required maxLength={30} className="uppercase" error={err("passportNumber")} />
                <DateField name="passportExpiry" label={t.passportExpiry} defaultValue={values.passportExpiry} range="future" locale={locale} t={{ pickDate: t.pickDate, year: t.year, month: t.month, day: t.day }} error={err("passportExpiry")} />
              </div>
              <Field name="nationality" defaultValue={values.nationality} label={t.nationality} autoComplete="country-name" required maxLength={56} error={err("nationality")} />
              <div className="grid items-start gap-3 sm:grid-cols-2">
                <Field name="visaNumber" defaultValue={values.visaNumber} label={t.visaNumber} autoComplete="off" spellCheck={false} required maxLength={30} className="uppercase" error={err("visaNumber")} />
                <DateField name="visaExpiry" label={t.visaExpiry} defaultValue={values.visaExpiry} range="future" locale={locale} t={{ pickDate: t.pickDate, year: t.year, month: t.month, day: t.day }} error={err("visaExpiry")} />
              </div>
            </div>
          )}

          <p className="mt-2 flex items-start gap-2 text-[12px] leading-[1.4] text-[var(--text-2)]">
            <svg viewBox="0 0 16 16" className="mt-0.5 size-3.5 shrink-0" aria-hidden>
              <path d="M4.5 7V5.2a3.5 3.5 0 0 1 7 0V7M3.5 7h9v7h-9z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            </svg>
            {t.idSecurity}
          </p>
        </fieldset>
      )}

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

        <Select
          name="bestTime"
          label={t.bestTime}
          defaultValue={values.bestTime || "any"}
          options={(Object.keys(t.times) as (keyof typeof t.times)[]).map((k) => ({ value: k, label: t.times[k] }))}
        />

        <div className="relative">
          <textarea
            id="f-message"
            name="message"
            rows={4}
            maxLength={1000}
            defaultValue={values.message}
            placeholder={t.messagePlaceholder}
            className="block w-full resize-y rounded-xl bg-[var(--tile)] px-4 pb-3.5 pt-7 text-[17px] shadow-[inset_0_0_0_1px_var(--border)] placeholder:text-[var(--text-2)] focus:shadow-[inset_0_0_0_2px_var(--action)] focus:outline-none"
          />
          <InsetLabel htmlFor="f-message">
            {t.message} ({t.optional})
          </InsetLabel>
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

      {link && (
        <fieldset className="grid gap-4">
          <legend className="type-eyebrow mb-4">{t.sectionAgree}</legend>
          <div
            id="link-terms"
            tabIndex={0}
            role="region"
            aria-label={t.termsLabel}
            className="max-h-64 overflow-y-auto whitespace-pre-line rounded-xl bg-[var(--tile)] px-4 py-3.5 text-[14px] leading-[1.6] text-[var(--text-2)] shadow-[inset_0_0_0_1px_var(--border)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
          >
            {link.terms}
          </div>
          {(["orderConfirmed", "termsAccepted"] as const).map((k) => (
            <div key={k} className="grid gap-1.5">
              <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-[1.45]">
                <input
                  type="checkbox"
                  name={k}
                  defaultChecked={values[k] === "on"}
                  required
                  aria-invalid={bad.has(k) || undefined}
                  aria-describedby={bad.has(k) ? `${k}-error` : undefined}
                  className="mt-0.5 size-5 shrink-0 accent-[var(--action)]"
                />
                <span>{t[k]}</span>
              </label>
              {bad.has(k) && (
                <p id={`${k}-error`} className="ps-8 text-[14px] text-[var(--danger)]">
                  {t.errors[k]}
                </p>
              )}
            </div>
          ))}
        </fieldset>
      )}

      <div className="grid gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary w-full !min-h-14 disabled:opacity-60 sm:w-auto sm:justify-self-start sm:!px-10">
          {pending ? t.submitting : link ? t.submitOrder : t.submit}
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

function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null
  return (
    <p id={`${id}-error`} className="flex items-center gap-1.5 text-[14px] text-[var(--danger)]">
      <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" aria-hidden>
        <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 4.5v4.2M8 11v.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {error}
    </p>
  )
}

const boxClass = (error?: string) =>
  clsx(
    "h-14 w-full rounded-xl bg-[var(--tile)] px-4 text-[17px] focus:outline-none",
    error
      ? "shadow-[inset_0_0_0_2px_var(--danger)]"
      : "shadow-[inset_0_0_0_1px_var(--border)] focus:shadow-[inset_0_0_0_2px_var(--action)]"
  )

/** Selects show their empty "Choose…" option in grey, like an empty field's placeholder */
const PLACEHOLDER_GREY = "[&:has(option[value='']:checked)]:text-[var(--text-2)] [&>option]:text-[var(--text)]"

/** Small label pinned inside the box, where Field's label sits once filled */
function InsetLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="pointer-events-none absolute start-4 top-[15px] -translate-y-1/2 text-[12px] text-[var(--text-2)]">
      {children}
    </label>
  )
}

/** Select, styled like Field: same height, label inside */
function Select({
  name,
  label,
  options,
  error,
  ...rest
}: {
  name: string
  label: string
  options: { value: string; label: string }[]
  error?: string
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = `f-${name}`
  return (
    <div className="grid gap-1.5">
      <div className="relative">
        <select
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={clsx(boxClass(error), "appearance-none pb-1.5 pe-10 pt-6", PLACEHOLDER_GREY)}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.value === "" ? true : undefined}>
              {o.label}
            </option>
          ))}
        </select>
        <InsetLabel htmlFor={id}>{label}</InsetLabel>
        <svg viewBox="0 0 10 6" className="pointer-events-none absolute end-4 top-1/2 size-3 -translate-y-1/2 text-[var(--text-2)]" aria-hidden>
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </div>
      <FieldError id={id} error={error} />
    </div>
  )
}

/** Keep digits only and lay them out as YYYY-MM-DD (at most 8 digits) */
function formatDate(raw: string, prev: string) {
  let digits = raw.replace(/\D/g, "").slice(0, 8)
  // Backspace over a dash: the dash comes back on reformat, so drop a digit instead
  if (raw.length < prev.length && digits === prev.replace(/\D/g, "")) digits = digits.slice(0, -1)
  if (digits.length > 6) return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`
  if (digits.length > 4) return `${digits.slice(0, 4)}-${digits.slice(4)}`
  return digits
}

const pad = (n: number) => String(n).padStart(2, "0")
const daysIn = (y: number, m: number) => new Date(y || 2000, m, 0).getDate()

/**
 * Date you can type (YYYY-MM-DD, digits only) or pick from year / month / day
 * lists. Looks the same on every system, unlike the browser's date input.
 * "past" lists the last 100 years (birthdays); "future" the next 15 (expiry dates).
 */
function DateField({
  name,
  label,
  error,
  defaultValue,
  range,
  locale,
  t,
}: {
  name: string
  label: string
  error?: string
  defaultValue?: string
  range: "past" | "future"
  locale: Locale
  t: { pickDate: string; year: string; month: string; day: string }
}) {
  const id = `f-${name}`
  const [value, setValue] = useState(defaultValue ?? "")
  const [open, setOpen] = useState(false)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const [pick, setPick] = useState({ y: "", m: "", d: "" })

  const thisYear = new Date().getFullYear()
  const years = Array.from({ length: range === "past" ? 101 : 16 }, (_, i) => (range === "past" ? thisYear - i : thisYear + i))
  const monthName = new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-CA", { month: locale === "zh" ? "long" : "short" })
  const days = daysIn(Number(pick.y), Number(pick.m) || 1)

  const choose = (part: "y" | "m" | "d", v: string) => {
    const next = { ...pick, [part]: v }
    // Switching to a shorter month: move the day back into range
    if (next.d && next.m && Number(next.d) > daysIn(Number(next.y), Number(next.m))) next.d = pad(daysIn(Number(next.y), Number(next.m)))
    setPick(next)
    if (next.y && next.m && next.d) setValue(`${next.y}-${next.m}-${next.d}`)
  }
  const toggle = () => {
    if (!open) setPick(m ? { y: m[1], m: m[2], d: m[3] } : { y: "", m: "", d: "" })
    setOpen(!open)
  }

  const part = (key: "y" | "m" | "d", partLabel: string, options: { value: string; label: string }[]) => (
    <div className="relative">
      <select
        id={`${id}-${key}`}
        value={pick[key]}
        onChange={(e) => choose(key, e.target.value)}
        className={clsx(boxClass(), "appearance-none pb-1.5 pe-8 pt-6", PLACEHOLDER_GREY)}
      >
        <option value="" disabled>
          —
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <InsetLabel htmlFor={`${id}-${key}`}>{partLabel}</InsetLabel>
      <svg viewBox="0 0 10 6" className="pointer-events-none absolute end-3.5 top-1/2 size-3 -translate-y-1/2 text-[var(--text-2)]" aria-hidden>
        <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </div>
  )

  return (
    <div className="grid gap-1.5">
      <div className="relative">
        <input
          id={id}
          name={name}
          value={value}
          onChange={(e) => setValue(formatDate(e.target.value, value))}
          inputMode="numeric"
          autoComplete="off"
          placeholder="YYYY-MM-DD"
          maxLength={10}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={clsx(boxClass(error), "pb-1.5 pe-14 pt-6 tabular-nums placeholder:text-[var(--text-2)]")}
        />
        <InsetLabel htmlFor={id}>{label}</InsetLabel>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={`${id}-pick`}
          aria-label={`${t.pickDate}: ${label}`}
          className={clsx(
            "absolute end-1.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg transition-colors",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus)]",
            open ? "text-[var(--action)]" : "text-[var(--text-2)] hover:text-[var(--text)]"
          )}
        >
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
            <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M3 8.5h14M7 2.75v3.5M13 2.75v3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {open && (
        <div id={`${id}-pick`} role="group" aria-label={`${t.pickDate}: ${label}`} className="grid grid-cols-[1.25fr_1fr_1fr] gap-2">
          {part("y", t.year, years.map((y) => ({ value: String(y), label: String(y) })))}
          {part(
            "m",
            t.month,
            Array.from({ length: 12 }, (_, i) => ({ value: pad(i + 1), label: monthName.format(new Date(2000, i, 1)) }))
          )}
          {part("d", t.day, Array.from({ length: days }, (_, i) => ({ value: pad(i + 1), label: String(i + 1) })))}
        </div>
      )}
      <FieldError id={id} error={error} />
    </div>
  )
}

/** Two big tappable options (a radio group styled as tiles) */
function Choice<V extends string>({
  name,
  label,
  value,
  onChange,
  options,
}: {
  name: string
  label: string
  value: V
  onChange: (v: V) => void
  options: Record<V, string>
}) {
  return (
    // Two short choices sit side by side on every screen, like a segmented control
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-3">
      {(Object.keys(options) as V[]).map((v) => (
        <label
          key={v}
          className={clsx(
            "relative grid min-h-14 cursor-pointer place-items-center rounded-xl px-3 py-2 text-center text-[15px] leading-[1.3] transition-shadow md:text-[17px]",
            "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]",
            value === v
              ? "shadow-[inset_0_0_0_2px_var(--action)]"
              : "shadow-[inset_0_0_0_1px_var(--border)] hover:shadow-[inset_0_0_0_1px_var(--text-2)]"
          )}
        >
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
          {options[v]}
        </label>
      ))}
    </div>
  )
}
