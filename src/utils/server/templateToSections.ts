export type TemplateSectionKey =
  | 'agreementTitle'
  | 'position'
  | 'jobDuties'
  | 'mainWorkplace'
  | 'workingHours'
  | 'salary'
  | 'overtime'
  | 'vacation'
  | 'socialSecurity'
  | 'pensionInsurance'
  | 'companyPolicy'
  | 'bonusProgram'
  | 'termination'
  | 'confidentiality'
  | 'dataProtection'
  | 'advanceVacationPay'
  | 'other'

/** Checked in this order — the more specific words first (e.g. "förskottssemester" before "semester"). */
const HEADING_RULES: [TemplateSectionKey, RegExp][] = [
  ['advanceVacationPay', /förskotts?semester|semester i förskott|advance (vacation|holiday)/i],
  ['overtime', /övertid|mertid|overtime/i],
  ['vacation', /semester|vacation|holiday|annual leave/i],
  ['pensionInsurance', /pension|försäkring|insurance/i],
  [
    'socialSecurity',
    /socialt skydd|social(a)? ?(trygghet|försäkring)|social (security|protection)/i,
  ],
  ['bonusProgram', /bonus|provision|commission|incitament/i],
  ['salary', /\blön|ersättning|arvode|salary|remuneration|compensation|\bpay\b|wage/i],
  ['workingHours', /arbetstid|working (hours|time)|hours of work/i],
  ['mainWorkplace', /arbetsplats|tjänsteställe|placering|workplace|place of work|work location/i],
  ['jobDuties', /arbetsuppgift|uppgifter|ansvarsområde|duties|responsibilit|tasks/i],
  [
    'position',
    /befattning|tjänst\b|position|titel|title|roll\b|role|anställningsform|anställningens (art|omfattning)|provanställning|probation|form of employment|employment (type|form)|tillträde|start date/i,
  ],
  ['termination', /uppsägning|avslut|upphörande|termination|notice|ending the employment/i],
  [
    'confidentiality',
    /sekretess|tystnadsplikt|lojalitet|konfidentiell|bisyssl|konkurrens|confidential|loyalty|non[- ]?compete|secondary employment/i,
  ],
  ['dataProtection', /personuppgift|dataskydd|gdpr|data protection|privacy|personal data/i],
  ['companyPolicy', /policy|policies|regelverk|riktlinjer|rules|guidelines|code of conduct/i],
  ['other', /övrigt|övriga|other|miscellaneous|general provisions|allmänna villkor/i],
]

/** "3.", "3.1", "§ 3", "III.", "a)" … at the start of a heading. */
const NUMBERING = /^(§\s*)?(\d+(\.\d+)*|[ivxlc]+|[a-z])[.)]\s*|^§\s*\d+\s*/i

function headingKey(line: string): TemplateSectionKey | null {
  const raw = line.trim()
  if (!raw || raw.length > 70) return null
  const text = raw
    .replace(NUMBERING, '')
    .replace(/[:：]\s*$/, '')
    .trim()
  if (!text || text.split(/\s+/).length > 8) return null
  if (/[.;,]$/.test(text)) return null // a sentence, not a heading
  for (const [key, re] of HEADING_RULES) if (re.test(text)) return key
  return null
}

/** Looks like a heading (short, numbered or ALL CAPS) but matches no section. */
function looksLikeHeading(line: string): boolean {
  const raw = line.trim()
  if (!raw || raw.length > 60 || /[.;,]$/.test(raw)) return false
  return NUMBERING.test(raw) || (raw === raw.toUpperCase() && /[A-ZÅÄÖ]{3}/.test(raw))
}

export interface TemplateSplitResult {
  sections: Partial<Record<TemplateSectionKey, string>>
  /** Notes for the manager (where unplaced text went, etc.). */
  warnings: string[]
  /** Blanks in the template to fill in, e.g. "[Namn]", "____". */
  blanks: string[]
}

export function splitTemplateIntoSections(fullText: string, isEn: boolean): TemplateSplitResult {
  const lines = fullText.replace(/\r\n?/g, '\n').replace(/ /g, ' ').split('\n')
  const buckets = new Map<TemplateSectionKey, string[]>()
  const push = (key: TemplateSectionKey, line: string) => {
    const list = buckets.get(key) ?? []
    list.push(line)
    buckets.set(key, list)
  }

  let current: TemplateSectionKey | null = null // null = before the first heading
  let titleTaken = false
  let headingsFound = 0
  let preambleLines = 0
  const unmatchedHeadings: string[] = []

  for (const line of lines) {
    const trimmed = line.trim()

    // Document title = first non-empty short line.
    if (!titleTaken && trimmed) {
      titleTaken = true
      if (trimmed.length <= 90 && !headingKey(trimmed)) {
        push('agreementTitle', trimmed)
        continue
      }
    }

    // "Lön: 45 000 kr per månad" → heading "Lön" + the rest as text.
    const colon = trimmed.match(/^([^:]{2,40}):\s+(.+)$/)
    if (colon && colon[1] && colon[2]) {
      const key = headingKey(colon[1])
      if (key) {
        current = key
        headingsFound++
        push(key, colon[2])
        continue
      }
    }

    const key = headingKey(trimmed)
    if (key && key !== current) {
      current = key
      headingsFound++
      continue // the heading itself is the section's title in the contract
    }

    if (current === null) {
      if (trimmed) preambleLines++
      push('other', line) // text before the first heading (e.g. the parties)
      continue
    }

    // A heading for something the contract has no section for → keep it in "Other".
    if (looksLikeHeading(trimmed) && !key) {
      current = 'other'
      unmatchedHeadings.push(trimmed)
      push('other', trimmed)
      continue
    }

    push(current, line)
  }

  const tidy = (list: string[]) =>
    list
      .join('\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()

  const sections: Partial<Record<TemplateSectionKey, string>> = {}
  for (const [key, list] of buckets) {
    const text = tidy(list)
    if (text) sections[key] = key === 'agreementTitle' ? text.split('\n')[0]! : text
  }

  const warnings: string[] = []
  if (headingsFound === 0) {
    warnings.push(
      isEn
        ? 'No section headings were recognised in the template, so all its text is under "Other". Move the parts to the right sections if needed.'
        : 'Inga avsnittsrubriker kändes igen i mallen, så all text ligger under "Övrigt". Flytta delarna till rätt avsnitt vid behov.',
    )
  } else {
    if (preambleLines > 0)
      warnings.push(
        isEn
          ? 'The text before the first heading in the template (e.g. the parties) is under "Other".'
          : 'Texten före första rubriken i mallen (t.ex. parterna) ligger under "Övrigt".',
      )
    if (unmatchedHeadings.length > 0)
      warnings.push(
        isEn
          ? `These parts had no matching section and are under "Other": ${unmatchedHeadings.slice(0, 6).join(', ')}`
          : `Dessa delar saknade ett matchande avsnitt och ligger under "Övrigt": ${unmatchedHeadings.slice(0, 6).join(', ')}`,
      )
  }

  // Blanks to fill in: [Namn], {namn}, <namn>, ____
  const found = new Set<string>()
  for (const m of fullText.matchAll(/\[[^\]\n]{1,60}\]|\{\{?[^}\n]{1,60}\}?\}|<[^>\n]{1,40}>/g))
    found.add(m[0])
  if (/_{4,}|\.{6,}/.test(fullText)) found.add('____')

  return { sections, warnings, blanks: [...found].slice(0, 20) }
}
