/**
 * Carriers a customer can port a number from, in the order the store's
 * port-in form lists them. `value` is what's sent to the admin; `zh` only
 * where the Chinese label differs. "Other" (typed in) is added by the form.
 */
export const CURRENT_CARRIERS: { value: string; zh?: string }[] = [
  { value: "Bell" },
  { value: "Rogers" },
  { value: "Fido" },
  { value: "Virgin Mobile" },
  { value: "Lucky Mobile" },
  { value: "Solo Mobile" },
  { value: "Primus Wireless" },
  { value: "7-Eleven SpeakOut" },
  { value: "Dave Wireless/Mobilicity" },
  { value: "Aliant Mobility" },
  { value: "NorthernTel Mobility" },
  { value: "Télébec Mobilité" },
  { value: "TELUS" },
  { value: "Fizz" },
  { value: "Koodo Mobile" },
  { value: "Cityfone" },
  { value: "SaskTel" },
  { value: "KORE" },
  { value: "Harmony" },
  { value: "Chatr Wireless" },
  { value: "MTS Allstream" },
  { value: "Eastlink Wireless" },
  { value: "Vidéotron" },
  { value: "Virgin Mobile (Prepaid)", zh: "Virgin Mobile（预付费）" },
  { value: "Public Mobile" },
  { value: "PC Mobile" },
  { value: "Freedom Mobile" },
  { value: "Phone Box (Rogers network)", zh: "Phone Box（Rogers 系）" },
  { value: "Phone Box (TELUS network)", zh: "Phone Box（TELUS 系）" },
  { value: "BellMTS" },
  { value: "Petro Canada" },
]

export const CURRENT_CARRIER_VALUES = new Set(CURRENT_CARRIERS.map((c) => c.value))
