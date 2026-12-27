// @ts-check
/**
 * <ui-date-picker name="when" aria-label="Departure" placeholder="yyyy-mm-dd" min="2026-01-01"></ui-date-picker>
 * A text box that takes a date typed as ISO text, yyyy-mm-dd, and a calendar that opens under it to choose one. Grown from UITextElement
 * (read text-field/text-field.js for the value, the editing, the events and the validity): the element is the form control and the box; its created
 * text part is typed into and carries role combobox, aria-haspopup="dialog", aria-expanded and aria-controls. The calendar is a
 * <ui-calendar data-part="calendar" data-created> the element creates (or the author's own, marked data-part="calendar"), a manual popover
 * anchored under the box (anchorPopup, ../../core/popup.js). The page defines both tags: calendar.define.js beside date-picker.define.js.
 *
 * The value is the text, as in ui-input (ISO, but for a time or the locale's dates, below): free text, submitted under `name`. It is a valid date when it is a real ISO date inside min and max;
 * anything else typed is kept and is invalid (badInput for text that is no date, rangeUnderflow and rangeOverflow outside the limits),
 * and shows nothing chosen in the calendar. The calendar always shows the text: this element writes the calendar's value, min, max and week-start
 * as attributes, never as properties (the calendar may be defined later), and never reads the calendar back.
 * With mode="time" the clock follows the nearest lang (D87): a locale on the 12-hour clock (en, ko, hi) shows and takes h:mm and its day period
 * (9:30 PM; 오후 9:30), and takes ISO hh:mm too; any other shows hh:mm and takes hh:mm, or h:mm for an hour under 10, with a colon or the language's own separator (fi 21.30), white space around it ignored, typed or written. A 24-hour clock also reads a 12-hour time with its day period, in the language's own 12-hour form with a colon or the language's own 12-hour separator (D142: 9:30 PM under h23 or de is 21:30; as অপৰাহ্ন 9.30 the same), and a 12-hour clock reads a 24-hour time only as ISO hh:mm (so 9:30 alone is badInput). The value is ISO hh:mm on the 24-hour clock in every locale,
 * through UITextElement's seam (textFor, valueFor): the property, the form value, the beforechange detail and the agent read 21:30, a page's or an
 * agent's 21:30 (or 9:30 PM) shows as 9:30 PM, and text that reads as no time is the value as it is (badInput). min and max are ISO hh:mm.
 * Datetime keeps its 24-hour text, yyyy-mm-ddThh:mm, without the opt-in.
 * With mode="date" and a locale that opts in (ui-locale dates="locale", D130) the text is the language's own date form, in its order and separators
 * (8.12.2026 under de, 12/8/2026 under en-US, 2026. 12. 8. under ko), Gregorian and in Latin digits whatever the language; the value is still ISO
 * yyyy-mm-dd (the seam again). A text is read in this order (D132): the text the picker itself last wrote (it reads back as its value, whatever the language's form makes of it, in the mode it was written in and in any language while it shows, D134, and again after an Undo of an erase, D133; after a change of the page's language or of the clock it stays as written, not rewritten into the new form when focus leaves, until the person edits it, D140),
 * then ISO, then the language's form, one or two digits for the day and month, the trailing separator optional, bidi marks removed; so where Intl writes year-day-month
 * with hyphens (ky, ug, kk-Arab, kk-CN) a person typing the language's own form gets the ISO reading. Text that reads as no real date is the value as it is (badInput, kept). A write (property, attribute, setValue, an agent) is canonical only:
 * locale text written is kept and invalid, and a value written or typed as ISO never changes when `dates` turns on; text the person typed in the language's form is read again when the locale's `dates` changes. Without the opt-in nothing changes.
 * Edited text of the picker's own datetime keeps its date (D148): while the text starts with the date text and joining text the picker wrote, an edited time, or one digit of the date read in the language's form first, reads the date as written (ky "2026-10-12 21:35" is 10 December), not as ISO. The memory stays over a blur in the middle of such an edit, while the text still is that (L-330). Limits: a fresh text typed over that repeats the date text and joining text, or is one digit from the date, reads as an edit; two digits edited in one focus read ISO at the second; the joining text must be the language's own (a plain space where it is ", " reads ISO).
 * Mode datetime under `dates: "locale"` shows the date's text, Intl's own joining text and the time in the clock in force (12/8/2026, 9:30 PM; 8.12.2026, 21:30 under de); it reads that form or ISO with a T, and
 * the value is yyyy-mm-ddThh:mm; typed text is read again when `dates` or `hourCycle` change, and a change of the clock leaves the picker's own text on screen (D142), so an edit of a 12-hour text under h23 reads as a time, and of a 24-hour text under h12.
 *
 * Mode range takes a first and a last date: the value is an ISO 8601 interval, yyyy-mm-dd/yyyy-mm-dd, and the text shows the two, as ISO or in the language's form under its dates, with an en dash between
 * (10.11.2026 – 14.11.2026). It reads two whole dates with a dash of any kind, a tilde or a slash between, white space around it optional. A last date before the first is kept and invalid, never put in order: a typed
 * year may be the mistake. The calendar has `range`: its first day chosen leaves it open, its second closes it.
 *
 * Its value changes through the change path (UIElement.proposeChange, ../../core/element.js), key `value`:
 *   typing, paste, drop, composition, setValue(), clear()   as in ui-input (reason `input-change` or `imperative`).
 *   choosing a day     a click on it, or Enter or Space while it has focus: the calendar closes and focus returns to the text, then beforechange
 *                      with reason `item-press` and the event, then input and change. The calendar's own beforechange is refused and does not leave the
 *                      calendar (this element listens to it), so one change is heard, from this element. A refusal leaves the text.
 * Keys, on the text part:
 *   Down, Alt+Down     open the calendar and move focus to its day (the text's date, else today, clamped to min and max). Each open shows that date (calendar.reveal()),
 *                      not the month the person last moved to.
 *   Alt+Up             close it.
 *   Escape             closes an open calendar (dismissable, ../../core/dismiss.js, taken before any layer outside, and an open modal dialog stays open),
 *                      focus goes to the text. Closed, it does nothing here, so a dialog around the picker takes it.
 *   Enter              as in ui-input (commit, submit), after closing an open calendar; except right after a day was chosen with the key held: the repeats choose and submit nothing.
 *   Space              types a space, except right after a day was chosen with the key held: the repeats type nothing.
 * Keys inside the calendar are the calendar's (the date grid); Escape and Alt+Up close it and return to the text. A press in the box opens the calendar and leaves the focus
 * in the text; Down then moves into it. A press outside, or focus leaving the box and the calendar, closes it and moves nothing.
 * Disabled or readonly, it never opens: no key, press or open = true opens it, and one open when it becomes readonly closes.
 * Tab from the text with the calendar open goes into it: its two month controls and its day are three Tab stops before the next field.
 * `open` is a property and a state, not a change key: writing it opens or closes; it fires no event. The calendar follows the browser's live
 * :popover-open, never event.newState. The calendar leaves the tab order while closed (display: none).
 * The trigger part, created at the end, is the calendar's button: a span with role button, tabindex="-1" (out of the tab order: the keyboard has Down), named as the calendar is (chooseDate, or chooseDates in mode range). A press on it
 * opens the calendar, or closes an open one, and leaves the focus in the text. In mode time it is hidden.
 */
import { CALENDAR } from '../icon/marks.js';
import { UITextElement } from '../text-field/text-field.js';
import { signal, untracked } from '../../core/signals.js';
import { anchorPopup, showPopup, relayToggle, pinRoom } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';
import { parseISO, parsePair } from '../calendar/calendar.js';
import { localeAt, langOf } from '../../core/locale.js';

/** `HH:mm` on the 24-hour clock as minutes since midnight, else null. @param {string} text @returns {number | null} */
const parseTime = (text) => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text); return m ? +m[1] * 60 + +m[2] : null; };
/** Minutes since midnight as ISO `HH:mm`. @param {number} t */
const iso = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

/**
 * The clock of a locale (D87, L-089): `twelve` where its hour cycle is h11 or h12, with its two day periods, whether the period comes first
 * (ko: 오후 9:30) and the literal between the hour and the minute. Read from Intl.DateTimeFormat with an hour in the format, since resolvedOptions()
 * names no hourCycle without one. @typedef {{ twelve: boolean, cycle: string, am: string, pm: string, first: boolean, sep: string, alt: Clock | null }} Clock
 */
/** @type {Map<string, Clock>} */
const clocks = new Map();
/** @param {string} lang @param {string} [cycle] @returns {Clock} */
const clockFor = (lang, cycle = 'locale') => {
  const key = `${lang}|${cycle}`;
  let clock = clocks.get(key);
  if (clock) return clock;
  // The provider's hourCycle (locale.js) when it is h12 or h23; "locale" is the language's own.
  const options = /** @type {Intl.DateTimeFormatOptions} */ ({ hour: 'numeric', minute: '2-digit', timeZone: 'UTC', numberingSystem: 'latn', ...(cycle === 'h12' || cycle === 'h23' ? { hourCycle: cycle } : {}) });
  let format;
  // A malformed lang (en_US) throws: the page's default locale then, as for no lang at all.
  try { format = new Intl.DateTimeFormat(lang || undefined, options); } catch { format = new Intl.DateTimeFormat(undefined, options); }
  const resolved = format.resolvedOptions().hourCycle ?? 'h23';
  const pm = format.formatToParts(Date.UTC(2026, 0, 1, 21, 5)), am = format.formatToParts(Date.UTC(2026, 0, 1, 9, 5));
  const at = (/** @type {Intl.DateTimeFormatPart[]} */ parts, /** @type {string} */ type) => parts.findIndex((p) => p.type === type);
  const hour = at(pm, 'hour'), period = at(pm, 'dayPeriod');
  const sep = (pm[hour + 1]?.type === 'literal' ? pm[hour + 1].value.trim() : '') || ':';
  const twelve = (resolved === 'h11' || resolved === 'h12') && period >= 0;
  // D142: a 24-hour clock also reads a 12-hour time with its day period, in the language's own 12-hour form (`alt`): null where the clock is twelve-hour already or the language has no 12-hour form.
  const alt = !twelve && cycle !== 'h12' ? clockFor(lang, 'h12') : null;
  clock = { twelve, cycle: resolved, am: twelve ? am[at(am, 'dayPeriod')]?.value ?? 'AM' : 'AM', pm: twelve ? pm[period].value : 'PM', first: twelve && period < hour, sep, alt: alt?.twelve ? alt : null };
  clocks.set(key, clock);
  return clock;
};
/** A period's text for matching: lower case, with no dots or spaces (p.m., PM and pm are one). @param {string} text */
const norm = (text) => text.toLowerCase().replace(/[.\s]/gu, '');
/** Escapes a literal for a RegExp. @param {string} text */
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** @type {Map<string, RegExp>} The time's reader per separator, made once. */
const timeRes = new Map();
/**
 * A time as a person types it in a clock: minutes since midnight and where its hour, minute and period sit in the text ([start, end]), else null.
 * Every clock takes ISO `HH:mm`, a 24-hour clock also an hour of one digit and its own separator (9:07, fi 21.30); a twelve-hour clock also takes its own form, h:mm (or hh:mm) and a period before or after (its own words,
 * or am and pm, any case, dots and spaces ignored; a or p alone too), the hour 1 to 12 (0 to 11 on h11).
 * @param {string} text @param {Clock} clock
 * @returns {{ t: number, hour: number[], minute: number[], period: number[] | null } | null}
 */
const readTime = (text, clock) => {
  let re = timeRes.get(clock.sep);
  if (!re) timeRes.set(clock.sep, re = new RegExp(`^(\\D*?)\\s*(\\d{1,2})(?::|${esc(clock.sep)})(\\d{2})\\s*(\\D*?)$`, 'du'));
  // Trimmed first: the pattern's own white space then has no long run to try every way (it was cubic in spaces).
  const lead = text.length - text.trimStart().length, trimmed = text.trim();
  const m = re.exec(trimmed);
  // A 24-hour clock's pattern knows its own separator and ":": a time in the language's 12-hour form may use another (as ".", oc "h"), so it goes to that reader whole (D142).
  if (!m || !m.indices) return clock.alt ? readTime(text, clock.alt) : null;
  for (const span of /** @type {number[][]} */ (/** @type {unknown} */ (m.indices))) if (span) { span[0] += lead; span[1] += lead; }
  const [, before, hh, mm, after] = m, ix = /** @type {number[][]} */ (/** @type {unknown} */ (m.indices));
  const h = +hh, min = +mm;
  if (min > 59) return null;
  const spans = { hour: ix[2], minute: ix[3] };
  if (!before && !after) {
    // A 24-hour clock takes one digit for an hour under 10 (Intl writes 9:07 in some engines, 09:07 in others) and its own separator (fi 21.30); a 12-hour clock needs its period, or ISO hh:mm.
    if (!clock.twelve) return h < 24 ? { t: h * 60 + min, ...spans, period: null } : null;
    const t = parseTime(`${hh}:${mm}`);
    return text === `${hh}:${mm}` && t !== null ? { t, ...spans, period: null } : null;
  }
  // A time with a day period under a 24-hour clock is read in the language's 12-hour form (D142): the text written under the old clock stays on screen when the clock changes.
  if (!clock.twelve) return clock.alt ? readTime(text, clock.alt) : null;
  if (before && after) return null;
  const word = norm(before || after), period = before ? ix[1] : ix[4];
  const isAm = word === norm(clock.am) || word === 'am' || word === 'a', isPm = word === norm(clock.pm) || word === 'pm' || word === 'p';
  if (isAm === isPm) return null;
  const h11 = clock.cycle === 'h11';
  if (h11 ? h > 11 : h < 1 || h > 12) return null;
  return { t: ((h11 ? h : h % 12) + (isPm ? 12 : 0)) * 60 + min, ...spans, period };
};
/** Minutes since midnight in a clock's own form: h:mm and its period on a twelve-hour clock (a plain space between), else ISO HH:mm. @param {number} t @param {Clock} clock */
const writeTime = (t, clock) => {
  if (!clock.twelve) return iso(t);
  const h = Math.floor(t / 60), shown = clock.cycle === 'h11' ? h % 12 : h % 12 || 12, period = h < 12 ? clock.am : clock.pm;
  const time = `${shown}${clock.sep}${String(t % 60).padStart(2, '0')}`;
  return clock.first ? `${period} ${time}` : `${time} ${period}`;
};
/** The form a clock takes, for a message: "h:mm AM or PM" (in its own words and order), else "hh:mm". @param {Clock} clock */
const formOf = (clock, ampm) => (clock.twelve ? (clock.first ? `${ampm} h${clock.sep}mm` : `h${clock.sep}mm ${ampm}`) : 'hh:mm');

/** The date and the time of a value in a mode: each a number or null (null also when the mode has no such part); `ok` is false when the text is not that mode's form. A time alone is read in the clock. @param {string} mode @param {string} text @param {Clock} clock */
const split = (mode, text, clock) => {
  if (mode === 'time') { const t = readTime(text, clock)?.t ?? null; return { ok: t !== null, date: null, time: t }; }
  if (mode === 'datetime') {
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(text);
    const d = m ? parseISO(m[1]) : null, t = m ? parseTime(m[2]) : null;
    return { ok: d !== null && t !== null, date: d, time: t };
  }
  if (mode === 'range') { const pair = parsePair(text); return { ok: pair !== null && pair[0] <= pair[1], date: pair?.[0] ?? null, time: null, last: pair?.[1] ?? null }; }
  const d = parseISO(text);
  return { ok: d !== null, date: d, time: null };
};
/** The yyyy-mm-dd at the start of a text, for the calendar: the text itself in date mode (the calendar reads what is no date as nothing), its date part in datetime mode, null otherwise. @param {string} mode @param {string} text */
const dateOf = (mode, text) => (mode === 'time' ? null : mode === 'date' || mode === 'range' ? text || null : (/^\d{4}-\d{2}-\d{2}(?=T|$)/.exec(text)?.[0] ?? null));


/** Bidi marks Intl wraps separators in (ar, fa, he): never part of the text shown or read. */
const BIDI = /[‎‏؜‪-‮⁦-⁩]/gu;
/** @param {string} text */
const noBidi = (text) => text.replace(BIDI, '');

/**
 * The form a language writes a date in (D130): its order and separators from Intl, always Gregorian, in Latin digits, at UTC, and whether it pads the day
 * and the month. `parts` are day, month and year fields and the literals between them; `re` reads text in that form.
 * @typedef {{ type: 'day' | 'month' | 'year', pad: boolean } | { type: 'literal', value: string }} DatePart
 * @typedef {{ parts: DatePart[], re: RegExp, fields: string[] }} DateForm
 */
/** @type {Map<string, DateForm | null>} */
const dateForms = new Map();
/** @param {string} lang @returns {DateForm | null} Null when Intl gives no day, month and year once each (the text is then ISO). */
const dateFormFor = (lang) => {
  if (dateForms.has(lang)) return dateForms.get(lang) ?? null;
  const options = /** @type {Intl.DateTimeFormatOptions} */ ({ year: 'numeric', month: 'numeric', day: 'numeric', calendar: 'gregory', numberingSystem: 'latn', timeZone: 'UTC' });
  let format;
  try { format = new Intl.DateTimeFormat(lang, options); } catch { format = new Intl.DateTimeFormat(undefined, options); }
  /** @type {DatePart[]} */
  const parts = [];
  // 8 January: a one-digit day and month show whether the language pads them (en-GB "08/01", de "8.1.").
  for (const p of format.formatToParts(Date.UTC(2026, 0, 8))) {
    if (p.type === 'day' || p.type === 'month') parts.push({ type: p.type, pad: p.value.length > 1 });
    else if (p.type === 'year') parts.push({ type: 'year', pad: true });
    else if (p.type === 'literal') {
      const last = parts.at(-1), value = noBidi(p.value);
      if (last?.type === 'literal') last.value += value; else parts.push({ type: 'literal', value });
    }
  }
  const fields = parts.filter((p) => p.type !== 'literal').map((p) => p.type);
  let form = null;
  if (fields.length === 3 && new Set(fields).size === 3) {
    // Before the first field and after the last, a literal is optional; between two, the language's separator with white space around it optional (white space alone when it is only that).
    const trimmed = (/** @type {DatePart | undefined} */ p) => (p?.type === 'literal' ? p.value.trim() : '');
    const outer = (/** @type {DatePart | undefined} */ p, /** @type {boolean} */ before) => { const v = trimmed(p); return v ? (before ? `(?:${esc(v)}\\s*)?` : `(?:\\s*${esc(v)})?`) : ''; };
    let body = '';
    parts.forEach((p, i) => {
      if (p.type !== 'literal') body += `(\\d{${p.type === 'year' ? 4 : '1,2'}})`;
      else if (i > 0 && i < parts.length - 1) body += trimmed(p) ? `\\s*${esc(trimmed(p))}\\s*` : '\\s+';
    });
    form = { parts, fields, re: new RegExp(`^\\s*${outer(parts[0], true)}${body}${outer(parts.at(-1), false)}\\s*$`, 'u') };
  }
  dateForms.set(lang, form);
  return form;
};
/** ISO yyyy-mm-dd as the form's text: the fields in its order, padded as the language pads, the year in four digits. @param {string} iso @param {DateForm} form */
const writeDate = (iso, form) => {
  const [y, m, d] = iso.split('-');
  return form.parts.map((p) => (p.type === 'literal' ? p.value : p.type === 'year' ? y : p.type === 'month' ? (p.pad ? m : String(+m)) : (p.pad ? d : String(+d)))).join('');
};
/** The ISO date a text means in a form (one or two digits, a trailing separator optional), else null. @param {string} text @param {DateForm} form */
const readDate = (text, form) => {
  const m = form.re.exec(text);
  if (!m) return null;
  const at = (/** @type {string} */ f) => m[1 + form.fields.indexOf(f)];
  const iso = `${at('year')}-${at('month').padStart(2, '0')}-${at('day').padStart(2, '0')}`;
  return parseISO(iso) === null ? null : iso;
};

/** The ISO date a text means: ISO first (D132: where Intl writes year-day-month with hyphens, ky "2026-08-12", an ISO-shaped text is ISO), else the language's own form. @param {string} text @param {DateForm} form */
const dateIn = (text, form) => (parseISO(text) !== null ? text : readDate(text, form));

/** @type {Map<string, string>} */
const joiners = new Map();
/**
 * The text Intl puts between a date and a time in a language (", " en and de, " " ko, bidi marks removed): the literals between the last date field and the
 * first time field of a numeric date with an hour and a minute. A language that puts the time first has none to give, so a plain space.
 * @param {string} lang
 */
const joinerFor = (lang) => {
  const hit = joiners.get(lang);
  if (hit !== undefined) return hit;
  const options = /** @type {Intl.DateTimeFormatOptions} */ ({ year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', calendar: 'gregory', numberingSystem: 'latn', timeZone: 'UTC' });
  let format;
  try { format = new Intl.DateTimeFormat(lang, options); } catch { format = new Intl.DateTimeFormat(undefined, options); }
  const parts = format.formatToParts(Date.UTC(2026, 0, 8, 21, 5));
  const isDate = (/** @type {Intl.DateTimeFormatPart} */ p) => p.type === 'year' || p.type === 'month' || p.type === 'day';
  const isTime = (/** @type {Intl.DateTimeFormatPart} */ p) => p.type === 'hour' || p.type === 'minute' || p.type === 'dayPeriod';
  const lastDate = parts.findLastIndex(isDate), firstTime = parts.findIndex(isTime);
  let joiner = lastDate >= 0 && firstTime > lastDate ? noBidi(parts.slice(lastDate + 1, firstTime).map((p) => p.value).join('')) : ' ';
  // The date's own form ends in a literal in some languages (ko "2026. 12. 8."): it is part of the date text, not of the joining text.
  const end = dateFormFor(lang)?.parts.at(-1);
  if (end?.type === 'literal' && joiner.startsWith(end.value)) joiner = joiner.slice(end.value.length);
  joiners.set(lang, joiner);
  return joiner;
};
/** An ISO date and an ISO time as the text of a date and time under the form: the date's text, Intl's own joining text, the time in the clock. @param {string} date @param {string} time @param {DateForm} form @param {string} lang @param {Clock} clock */
const writeDateTime = (date, time, form, lang, clock) => `${writeDate(date, form)}${joinerFor(lang)}${writeTime(parseTime(time) ?? 0, clock)}`;
/** True when two texts differ by one inserted, deleted or replaced digit. @param {string} a @param {string} b */
const oneDigitApart = (a, b) => {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const rest = a.length === b.length ? [a.slice(i + 1), b.slice(i + 1)] : a.length > b.length ? [a.slice(i + 1), b.slice(i)] : [a.slice(i), b.slice(i + 1)];
  const digit = (/** @type {string | undefined} */ c) => c !== undefined && /\d/.test(c);
  // The digit that differs: both of a replaced pair, the one inserted or deleted in the longer text.
  return rest[0] === rest[1] && (a.length === b.length ? digit(a[i]) && digit(b[i]) : digit((a.length > b.length ? a : b)[i]));
};
/**
 * The date part of a text the person edited from the picker's own (D148): `mine` is the date text the picker wrote, the ISO date it stood for and the joining text it put after it (a text that joins
 * its parts otherwise, an ISO "T", is typed fresh and reads ISO first, D132). The same text is that date;
 * a text one digit apart is read in the language's own form first (the picker wrote it in that form, so ISO would turn ky "2026-10-12" into another day); any other text reads ISO first (D132).
 * @param {string} left @param {DateForm} form @param {{ text: string, date: string, joiner: string }} mine
 */
const dateOfEdit = (left, form, mine) => {
  if (left === mine.text) return mine.date;
  if (oneDigitApart(left, mine.text)) return readDate(left, form) ?? dateIn(left, form);
  return dateIn(left, form);
};
/**
 * The ISO date and time (yyyy-mm-ddThh:mm) a text means: a date in the form (or ISO), a joining text, a "T" or white space, and a time in the clock (or ISO), else null.
 * Every place where the date could end is tried; a split with nothing between the parts is skipped. @param {string} text @param {DateForm} form @param {string} lang @param {Clock} clock
 */
const readDateTime = (text, form, lang, clock, mine = null) => {
  if (text.length > MAX_DATETIME) return null;
  for (const { left, right, gap } of splits(text, lang)) {
    // A joining text (or a T, or white space) must stand between them: form.re allows white space round a separator, so without one a year-first partial date takes the time's first digit ("2026/12/ 2" and "1:30").
    if (!gap) continue;
    const date = mine && text.slice(left.length, text.length - right.length) === mine.joiner ? dateOfEdit(left, form, mine) : dateIn(left, form);
    if (date === null) continue;
    const read = readTime(right, clock);
    if (read) return `${date}T${iso(read.t)}`;
  }
  return null;
};
/**
 * The time a text holds whose date part may not read (2/30/2026, 9:30 PM): ISO hh:mm of what follows a joining text (Intl's, a T, white space or a comma) after a left part
 * that has the shape of a date in the form (its three numeric fields in the language's order, or ISO), and reads as a time; else null. A text with no such left part holds no time:
 * a time typed alone (21:30), or a date whose separator is the time's (fi 8.12.26), is no date and a time. @param {string} text @param {string} lang @param {Clock} clock @param {DateForm} form
 */
const timeInText = (text, lang, clock, form) => {
  if (text.length > MAX_DATETIME) return null;
  for (const { left, right, gap } of splits(text, lang)) {
    if (!gap || !(form.re.test(left) || /^\d{4}-\d{2}-\d{2}$/.test(left))) continue;
    const read = readTime(right, clock);
    if (read) return iso(read.t);
  }
  return null;
};
/** What may stand between the two dates of a range: a dash of any kind, a tilde or a slash. The dates use some of them too: only a split with a whole date, its year in four digits, on each side reads, and there is one at most. */
const BETWEEN = /\s*[-\u2010-\u2015/~\u301C\uFF5E]\s*/gu;
/** The ISO interval a text of two dates means, in the order typed, else null. @param {string} text @param {DateForm | null} form */
const readRange = (text, form) => {
  if (text.length > MAX_DATETIME) return null;
  const one = (/** @type {string} */ part) => (form ? dateIn(part, form) : parseISO(part) !== null ? part : null);
  for (const gap of text.matchAll(BETWEEN)) {
    const from = one(text.slice(0, gap.index).trim()), to = from === null ? null : one(text.slice(gap.index + gap[0].length).trim());
    if (to !== null) return `${from}/${to}`;
  }
  return null;
};
/** No date and time a person types is longer: a longer text is read as nothing, so a paste costs nothing to refuse. */
const MAX_DATETIME = 64;
/** @type {Map<string, RegExp>} */
const leads = new Map();
/** Every place a text could split into a date and a time: the left without trailing joining characters, the right without the joining text, both not empty. @param {string} text @param {string} lang */
function* splits(text, lang) {
  let lead = leads.get(lang);
  if (!lead) { const joiner = joinerFor(lang).trim(); leads.set(lang, lead = new RegExp(`^[\\s,\u060C;]*(?:${joiner ? `${esc(joiner)}|` : ''}T(?=\\d))?\\s*`, 'u')); }
  for (let i = 1; i < text.length; i++) {
    const left = text.slice(0, i).replace(/[\s,\u060C;T]+$/u, ''), right = text.slice(i).replace(lead, '');
    if (left && right) yield { left, right, gap: left.length < i || right.length < text.length - i };
  }
}

let serial = 0;
/** No text of the picker's own is remembered. @typedef {{ text: string, value: string, mode: string, dates: string }} Own */
/** @type {Own} */
const NO_PAIR = Object.freeze({ text: '', value: '', mode: '', dates: '' });
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

export class UIDatePicker extends UITextElement {
  static props = {
    min: String,
    max: String,
    weekStart: { type: Number, default: 1, attribute: 'week-start' },
    mode: { type: String, values: ['date', 'datetime', 'time', 'range'], default: 'date' },
    open: { type: Boolean, attribute: false },
  };
  /** The popup's name and the validation messages (locale.js). */
  static phrases = {
    chooseDate: 'Choose date', chooseDates: 'Choose a first and a last date', amOrPm: '{am} or {pm}',
    timeBad: 'Please enter a time as {form}.', dateTimeBad: 'Please enter a date and time as {form}.', dateBad: 'Please enter a date as {form}.',
    timeUnder: 'Please choose {time} or a later time.', timeOver: 'Please choose {time} or an earlier time.',
    dateUnder: 'Please choose {date} or a later date.', dateOver: 'Please choose {date} or an earlier date.',
    rangeBad: 'Please enter a first and a last date as {form}.', rangeOrder: 'Please enter a last date on or after the first.',
    formDay: 'dd', formMonth: 'mm', formYear: 'yyyy',
  };
  static parts = {
    text: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'combobox', 'aria-haspopup': 'dialog' } },
    trigger: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'button', tabindex: '-1', 'aria-haspopup': 'dialog' } },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js); setValue and clear are UITextElement's. `open` is state. */
  static agent = Object.freeze({ component: 'date-picker', key: 'value', state: Object.freeze(['open', 'min', 'max', 'placeholder', 'required']), actions: Object.freeze(['setValue', 'clear']) });

  #open = signal(false);
  /** Set by the keys that open the calendar: focus moves into it once it shows. */
  #into = false;
  /** The key (Enter or a space) that chose a day and has not been released: its repeats are swallowed (they would commit and submit, or type spaces, in the text). */
  #held = '';
  /** The text the person last typed or pasted (an input event on the part), never a script's write: only that is read again when the locale's dates change. */
  #typed = '';
  /**
   * What this picker last wrote to its text part in a date or datetime form, when that text is not the value itself (D132): text equal to it reads back as that value,
   * whatever the language's form makes of it, in the mode it was written in and in any language while that text shows (D134; the base's compare after a change of language or clock is given the text that stands, so it never rewrites it, D140). Replaced by every write (a write whose
   * text is its value leaves none); emptied when the value is emptied (kept aside in `#erased`, see below), and by a change of the locale's dates that left another text or value (L-274).
   * A form reset and a mode change leave it: where they rewrite the part the write replaces it, where they do not the part still shows it (L-275).
   */
  #wrote = NO_PAIR;
  /** The pair an emptied value took out, kept for one Undo (`historyUndo`) that brings its text back (D133); dropped by the next write of a non-empty value, a mode change and a reset (a reset that empties a value that has a pair takes that pair aside again). */
  #erased = NO_PAIR;
  /** The locale's `dates` at the effect's last run, null before the first. */
  #datesSeen = /** @type {string | null} */ (null);
  /** The locale's `hourCycle` at the effect's last run: in datetime a change of the clock reads typed text again. */
  #cycleSeen = /** @type {string | null} */ (null);

  /** The calendar: the author's marked part, else the one this element creates. @returns {HTMLElement} */
  get calendar() {
    let cal = /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="calendar"]'));
    if (!cal) {
      cal = /** @type {HTMLElement} */ (document.createElement('ui-calendar'));
      cal.setAttribute('data-part', 'calendar');
      cal.setAttribute('data-created', '');
      this.append(cal);
    }
    return cal;
  }

  /** Whether the calendar is showing. Writing it opens (not while disabled or readonly) or closes; it fires no event. */
  get open() { return this.#open.value; }
  set open(value) { if (!value) this.#open.value = false; else if (this.#canOpen) this.#open.value = true; }
  /** Editable, and has a calendar to show: a time-only picker never opens. */
  get #canOpen() { return this.editable && /** @type {any} */ (this).mode !== 'time'; }
  /** The clock of the nearest lang (the element's own, an ancestor's, the root's): twelve-hour where that locale uses it (D87). */
  get #clock() {
    let locale;
    try { locale = this.locale.value; } catch { locale = localeAt(this); } // not connected yet: a one-time read
    return clockFor(this.closest('[lang]')?.getAttribute('lang') ?? '', locale.hourCycle);
  }

  /** Whether the element has its own week-start attribute: only then does it pass one to its calendar (else the calendar reads the locale's). */
  #own = signal(false);
  /** @param {string} attribute @param {string | null} before @param {string | null} text */
  attributeChangedCallback(attribute, before, text) {
    if (attribute === 'week-start') this.#own.value = text !== null;
    super.attributeChangedCallback(attribute, before, text);
  }

  /** The form of the dates the locale opts into (ui-locale dates="locale", D130): date and datetime modes, else null and the text is ISO. @returns {DateForm | null} */
  get #dateForm() {
    if (/** @type {any} */ (this).mode === 'time') return null;
    let locale;
    try { locale = this.locale.value; } catch { locale = localeAt(this); } // not connected yet: a one-time read
    return locale.dates === 'locale' ? dateFormFor(langOf(this)) : null;
  }

  /** The seam of UITextElement (text-field.js): in mode time a value in ISO HH:mm shows in the locale's clock (21:30 is 9:30 PM in en); in mode date under the locale's dates yyyy-mm-dd shows in the language's form (8.12.2026 under de); anything else shows as it is. @param {string} value */
  textFor(value) {
    const text = this.#shows(value);
    // The base calls this to write the part (or to compare with it): what the picker writes in a date form reads back as the same value (D132). Every write replaces the pair.
    // A limit in a message and a pick's event data go through #shows and are no write; nor is a call for text that is not the value (a page's own `textFor('abc')`):
    // the base always asks for the value it holds.
    const self = /** @type {any} */ (this), mode = self.mode;
    if (mode === 'time' || value !== self.value) return text;
    const dates = this.#dates, own = this.#wrote;
    // D140: the part shows what was written for this value, and only the language or the clock moved since (the locale's `dates` is the same): the base's compare gets
    // the text that stands, so it does not rewrite it when focus leaves. It stays until the person edits it, and reads as its value while it shows (D134).
    if (own.value === value && own.dates === dates && this.#partText() === own.text) return own.text;
    // L-330: focus leaving text that reads as no date asks for the text itself as the value; the part still shows the picker's own text, edited (its date text alone, or with its joining text after, or one digit from it), so the memory stays: it describes what is on screen, and the next edit reads that date (D148). The first text that is none of these drops it, as every write does.
    if (mode === 'datetime' && value === this.#partText() && this.#editsOwn(value)) return text;
    // Under the locale's dates a text equal to its value that is a real date (sv, fr-CA, lt, en-CA write ISO) is remembered too, so a change of language does not rewrite it either (D140).
    this.#wrote = (text !== value || (dates === 'locale' && split(mode, value, this.#clock).ok)) ? { text, value, mode, dates } : NO_PAIR;
    if (value !== '') this.#erased = NO_PAIR;
    return text;
  }

  /** What the text part holds now, '' before it exists (a call before connect must not create it). */
  #partText() { return this.querySelector(':scope > [data-part="text"]')?.textContent ?? ''; }

  /** The picker's own datetime text as its date text, ISO date and joining text (D148), when the remembered write's text still starts with that date text and joining text in this language's form; else null. @param {DateForm} form @returns {{ text: string, date: string, joiner: string } | null} */
  #ownDate(form) {
    const own = this.#wrote;
    // A pair is only ever made for a real value in its mode (textFor), so a datetime pair holds an ISO date and time, and a date pair's text never begins with its date text and a joining text.
    if (own === NO_PAIR) return null;
    const date = own.value.slice(0, 10), shown = writeDate(date, form), joiner = joinerFor(langOf(this));
    return noBidi(own.text).startsWith(shown + joiner) ? { text: shown, date, joiner } : null;
  }

  /** Whether a text is the picker's own datetime text edited in the time (D148): it begins with the date text it wrote, alone or with the joining text after, or with a date text one digit from it and the joining text after. @param {string} text */
  #editsOwn(text) {
    const form = this.#dateForm, mine = form && this.#ownDate(form);
    if (!mine) return false;
    const clean = noBidi(text);
    if (clean === mine.text) return true;
    for (let k = mine.text.length - 1; k <= mine.text.length + 1; k++) if (oneDigitApart(clean.slice(0, k), mine.text) || clean.slice(0, k) === mine.text) { if (clean.startsWith(mine.joiner, k)) return true; }
    return false;
  }

  /** The locale's `dates` now: '' before the element is connected. */
  get #dates() {
    try { return this.locale.value.dates ?? ''; } catch { return localeAt(this).dates ?? ''; }
  }

  /** The text a value shows as, with no memory of it. @param {string} value */
  #shows(value) {
    if (/** @type {any} */ (this).mode !== 'time') {
      const form = this.#dateForm;
      if (form && /** @type {any} */ (this).mode === 'datetime') {
        const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(value);
        return m && parseISO(m[1]) !== null && parseTime(m[2]) !== null ? writeDateTime(m[1], m[2], form, langOf(this), this.#clock) : value;
      }
      const one = (/** @type {string} */ date) => (form ? writeDate(date, form) : date);
      if (/** @type {any} */ (this).mode === 'range' && parsePair(value)) return value.split('/').map(one).join(' – ');
      return parseISO(value) !== null ? one(value) : value;
    }
    const t = parseTime(value);
    return t === null ? value : writeTime(t, this.#clock);
  }

  /** A time as ISO HH:mm in the clock in force, else the text as it is; any other mode's text as it is. @param {string} text */
  #timeFor(text) {
    if (/** @type {any} */ (this).mode !== 'time') return text;
    const read = readTime(text, this.#clock);
    return read ? iso(read.t) : text;
  }

  /** The seam: in mode time a text that reads as a time in the locale's clock (or ISO) gives ISO HH:mm; in mode date under the locale's dates ISO text or the language's form gives ISO yyyy-mm-dd (bidi marks removed); other text is the value as it is (and invalid). @param {string} text */
  valueFor(text) {
    if (/** @type {any} */ (this).mode === 'time') return this.#timeFor(text);
    const form = this.#dateForm, range = /** @type {any} */ (this).mode === 'range';
    if (!form && !range) return text;
    // Its own text first, then ISO, then the language's form (D132): in the languages that write year-day-month with hyphens only the first keeps what the picker wrote.
    const own = this.#wrote;
    if (text !== '' && text === own.text && own.mode === /** @type {any} */ (this).mode) return own.value;
    const clean = noBidi(text);
    if (range) return readRange(clean, form) ?? text;
    if (!form) return text;
    if (/** @type {any} */ (this).mode === 'datetime') {
      // D148: text the person edited from the picker's own (its date part unchanged or one digit off) keeps the date the picker wrote, as long as the picker's text still starts with the date in this language's form.
      const mine = this.#ownDate(form);
      return readDateTime(clean, form, langOf(this), this.#clock, mine) ?? text;
    }
    return dateIn(clean, form) ?? text;
  }

  /** A form reset forgets what was typed; what the picker wrote stays while the part still shows it, and where the reset rewrites the part its write is the next pair. */
  formResetCallback() {
    this.#erased = NO_PAIR;
    this.#typed = '';
    super.formResetCallback();
  }

  /** A time written in the locale's form (el.value = '9:30 PM', or a value attribute) is kept as ISO; so is one written before mode time was read. A date is not: a write is canonical only (D130). @param {string} name @param {unknown} value @param {unknown} before */
  changed(name, value, before) {
    const self = /** @type {any} */ (this);
    if (name === 'mode') { this.#erased = NO_PAIR; this.#typed = ''; }
    if (name === 'value') {
      // An emptied value forgets what was written (kept aside in `#erased` for an Undo of the erase, D133); text the person typed stays "typed" only while the value is what it reads as (any other write, a script's, a pick or a reset, is not typed).
      if (value === '') { if (this.#wrote !== NO_PAIR) this.#erased = this.#wrote; this.#wrote = NO_PAIR; }
      if (this.#typed !== '' && typeof value === 'string' && this.valueFor(this.#typed) !== value) this.#typed = '';
    }
    if ((name === 'value' || name === 'mode') && typeof self.value === 'string') {
      const iso = this.#timeFor(self.value);
      if (iso !== self.value) { self.value = iso; if (name === 'value') return; }
    }
    super.changed(name, value, before);
  }

  /** An action: as UITextElement's, a time read through the clock first, so an agent's 9:30 PM is 21:30. A date is canonical only. @param {string | number} value */
  setValue(value) { return super.setValue(this.#timeFor(String(value ?? ''))); }

  /** The form a date is typed in, for a message: "dd.mm.yyyy" under de (its order and separators, the field names phrases), else "yyyy-mm-dd". */
  #dateFormText() {
    const form = this.#dateForm;
    if (!form) return 'yyyy-mm-dd';
    const names = { day: 'formDay', month: 'formMonth', year: 'formYear' };
    return form.parts.map((p) => (p.type === 'literal' ? p.value : this.phrase(names[p.type]))).join('');
  }

  /** The form a date and time is typed in, for a message: the date's form, Intl's joining text, the clock's form ("dd.mm.yyyy, hh:mm" under de), else "yyyy-mm-ddThh:mm". */
  #dateTimeFormText() {
    if (!this.#dateForm) return 'yyyy-mm-ddThh:mm';
    const clock = this.#clock;
    return `${this.#dateFormText()}${joinerFor(langOf(this))}${formOf(clock, this.phrase('amOrPm', { am: clock.am, pm: clock.pm }))}`;
  }

  /** A limit in a message: in datetime under the locale's dates, its date in the language's form; else as textFor shows it. @param {string} limit */
  #limitText(limit) {
    const form = this.#dateForm, date = dateOf(/** @type {any} */ (this).mode, limit);
    return form && /** @type {any} */ (this).mode === 'datetime' && date !== null && parseISO(date) !== null ? writeDate(date, form) : this.#shows(limit);
  }

  /** @returns {import('../../core/form.js').Problem | null} */
  problem() {
    const found = super.problem();
    if (found) return found;
    const self = /** @type {any} */ (this), value = self.value;
    if (value === '') return null;
    const anchor = /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="text"]')) ?? undefined;
    const mode = self.mode, clock = this.#clock, parts = split(mode, value, clock);
    if (mode === 'range' && !parts.ok) {
      const form = this.#dateFormText();
      return { flags: { badInput: true }, message: parts.date === null ? this.phrase('rangeBad', { form: `${form} – ${form}` }) : this.phrase('rangeOrder'), anchor };
    }
    if (!parts.ok) return { flags: { badInput: true }, message: mode === 'time' ? this.phrase('timeBad', { form: formOf(clock, this.phrase('amOrPm', { am: clock.am, pm: clock.pm })) }) : mode === 'datetime' ? this.phrase('dateTimeBad', { form: this.#dateTimeFormText() }) : this.phrase('dateBad', { form: this.#dateFormText() }), anchor };
    if (mode === 'time') {
      const lo = parseTime(self.min), hi = parseTime(self.max);
      if (lo !== null && parts.time < lo) return { flags: { rangeUnderflow: true }, message: this.phrase('timeUnder', { time: writeTime(lo, clock) }), anchor };
      if (hi !== null && parts.time > hi) return { flags: { rangeOverflow: true }, message: this.phrase('timeOver', { time: writeTime(hi, clock) }), anchor };
      return null;
    }
    const n = parts.date, lo = parseISO(dateOf(mode, self.min) ?? ''), hi = parseISO(dateOf(mode, self.max) ?? '');
    if (lo !== null && n < lo) return { flags: { rangeUnderflow: true }, message: this.phrase('dateUnder', { date: this.#limitText(self.min) }), anchor };
    if (hi !== null && (parts.last ?? n) > hi) return { flags: { rangeOverflow: true }, message: this.phrase('dateOver', { date: this.#limitText(self.max) }), anchor };
    return null;
  }

  disconnectedCallback() { this.#open.value = false; super.disconnectedCallback(); }

  /** The record follows the live state: a calendar hidden by the page or the browser is closed here too. */
  #live() { if (this.#open.peek() && !this.calendar.matches(':popover-open')) this.#open.value = false; }

  /** Opens the calendar, and moves focus into it when `into`. @param {boolean} into */
  #show(into) {
    if (!this.#canOpen) return;
    this.#live();
    if (this.#open.peek()) { if (into) this.#focusCalendar(); return; }
    this.#into = into;
    this.#open.value = true;
  }

  /**
   * Time only: Up and Down move the part of the time the caret is in (the nearest, between them) by one, as a time input does: the hour wraps
   * inside its clock (1 to 12 inside its period on a twelve-hour clock, so 11 AM goes to 12 AM; 0 to 23 else), the minute inside 0 to 59, and the
   * period, a part of its own, turns AM to PM and back. The text is then written in the clock's own form (21:30 typed in en becomes 9:31 PM), the caret
   * in the same part; an empty or invalid text becomes midnight (12:00 AM, or 00:00). @param {number} by @param {Event} event
   */
  #step(by, event) {
    if (!this.editable) return;
    const clock = this.#clock, part = this.textPart, read = readTime(part.textContent ?? '', clock);
    // The caret as a character offset: an anchor on the part itself (focus() puts it there, after the text node) counts in child nodes.
    const sel = getSelection(), node0 = sel?.anchorNode, length = part.textContent?.length ?? 0;
    const at = !sel || !node0 || !part.contains(node0) ? 0 : node0 === part ? (sel.anchorOffset >= part.childNodes.length ? length : 0) : sel.anchorOffset;
    /** @param {NonNullable<typeof read>} r */
    const nearest = (r) => {
      const far = (/** @type {number[]} */ [s, e]) => (at < s ? s - at : at > e ? at - e : 0);
      return /** @type {const} */ (['hour', 'minute', 'period']).filter((k) => r[k]).reduce((best, k) => (far(/** @type {number[]} */ (r[k])) < far(/** @type {number[]} */ (r[best])) ? k : best));
    };
    const which = read ? nearest(read) : 'hour';
    let t = 0;
    if (read) {
      const h = Math.floor(read.t / 60), m = read.t % 60;
      if (which === 'period') t = (read.t + 720) % 1440;
      else if (which === 'minute') t = h * 60 + (m + by + 60) % 60;
      else if (clock.twelve) { const half = h >= 12 ? 12 : 0; t = (half + (h - half + by + 12) % 12) * 60 + m; }
      else t = ((h + by + 24) % 24) * 60 + m;
    }
    // The value is ISO; the text the base then shows for it is the clock's (textFor).
    const next = iso(t), shown = writeTime(t, clock);
    this.proposeText(next, { reason: 'input-change', event, touch: true, announce: 'commit', input: { inputType: 'insertReplacementText', data: shown } });
    // The caret stays in the part it was in, as far into it as it was.
    const node = part.firstChild, now = readTime(part.textContent ?? '', clock);
    if (!node || !sel || !now) return;
    const was = read?.[which] ?? [0, 0], span = /** @type {number[]} */ (now[which] ?? now.hour);
    sel.collapse(node, Math.min(span[0] + Math.max(at - was[0], 0), span[1]));
  }

  #focusCalendar() { /** @type {any} */ (this.calendar).focus?.(); }

  /** Chooses a day: the calendar closes, focus returns to the text, then the date is proposed as the text (not when readonly). @param {string} iso @param {Event} [event] */
  #choose(iso, event) {
    if (this.isDisabled) return;
    this.#open.value = false;
    this.textPart.focus();
    if (event?.type === 'keydown' && (/** @type {KeyboardEvent} */ (event).key === 'Enter' || /** @type {KeyboardEvent} */ (event).key === ' ')) this.#held = /** @type {KeyboardEvent} */ (event).key;
    if (!this.editable) return;
    // A date and time picker keeps the time already typed (else 00:00): choosing a day changes the date only.
    if (/** @type {any} */ (this).mode === 'datetime') {
      const value = /** @type {any} */ (this).value, had = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})$/.exec(value);
      // Else the time of text whose date part does not read (2/30/2026, 9:30 PM), under the locale's dates; else midnight.
      const time = had && parseTime(had[1]) !== null ? had[1] : this.#dateForm ? timeInText(noBidi(value), langOf(this), this.#clock, this.#dateForm) : null;
      iso = `${iso}T${time ?? '00:00'}`;
    }
    this.proposeText(iso, { reason: 'item-press', event, touch: true, announce: 'commit', input: { inputType: 'insertReplacementText', data: this.#shows(iso) } });
  }

  /** The day the calendar shows: dateOf's, and in datetime under the locale's dates a date typed alone in the language's form (8.12.2026) too, so choosing the shown day completes it. Only typed text is read by the form, and ISO first (D132); a written value is ISO. */
  #shownDate() {
    const self = /** @type {any} */ (this), form = this.#dateForm, value = self.value;
    if (self.mode === 'datetime' && form && value === this.#typed) {
      const clean = noBidi(value), mine = this.#ownDate(form);
      // The picker's own date text alone (its time and joining text erased) is the date the picker wrote, not the ISO reading of it (L-330, D148).
      if (mine && clean === mine.text) return mine.date;
      if (parseISO(clean) === null) { const alone = readDate(clean, form); if (alone !== null) return alone; }
    }
    // A first date typed alone is the day the calendar opens on.
    if (self.mode === 'range' && form && value === this.#typed) return dateIn(noBidi(value), form) ?? dateOf(self.mode, value);
    return dateOf(self.mode, value);
  }

  /** What the kit last wrote as the popup's name (a field, so a reconnect remembers it). @type {string | null} */
  #popupName = null;
  /** The same for the trigger's name. @type {string | null} */
  #triggerName = null;

  connected() {
    const self = /** @type {any} */ (this);
    const part = this.textPart, cal = this.calendar;
    this.use(() => relayToggle(this, () => this.calendar));
    if (!cal.id) cal.id = `ui-date-picker-calendar-${++serial}`;
    put(cal, 'popover', 'manual');
    if (!cal.hasAttribute('role')) cal.setAttribute('role', 'dialog');
    // The popup's name: the page's phrase, written over the kit's own last write only; an author's name is kept.
    if (!cal.hasAttribute('aria-labelledby')) {
      this.effect(() => {
        const text = this.phrase(self.mode === 'range' ? 'chooseDates' : 'chooseDate'), now = cal.getAttribute('aria-label');
        if (now === null || now === this.#popupName) { cal.setAttribute('aria-label', text); this.#popupName = text; }
      });
    }

    const trigger = /** @type {HTMLElement} */ (this.ensurePart('trigger'));
    if (!trigger.firstChild) trigger.innerHTML = `<svg viewBox="0 0 256 256" aria-hidden="true" focusable="false"><path d="${CALENDAR}"></path></svg>`;
    put(trigger, 'aria-controls', cal.id);
    if (!trigger.hasAttribute('aria-labelledby')) {
      this.effect(() => {
        const text = this.phrase(self.mode === 'range' ? 'chooseDates' : 'chooseDate'), now = trigger.getAttribute('aria-label');
        if (now === null || now === this.#triggerName) { trigger.setAttribute('aria-label', text); this.#triggerName = text; }
      });
    }
    this.effect(() => { const time = self.mode === 'time'; if (trigger.hidden !== time) trigger.hidden = time; });
    this.effect(() => put(trigger, 'aria-expanded', String(this.#open.value)));

    // The calendar shows what the text says, its limits and its week start: attributes only.
    this.effect(() => {
      put(cal, 'range', self.mode === 'range' ? '' : null);
      put(cal, 'value', this.#shownDate());
      put(cal, 'min', dateOf(self.mode, self.min));
      put(cal, 'max', dateOf(self.mode, self.max));
      put(cal, 'week-start', this.#own.value ? String(self.weekStart) : null);
      put(cal, 'disabled', this.isDisabled || !this.editable ? '' : null);
    });
    // Time only: a plain text box, with no calendar to name or open.
    this.effect(() => {
      const time = self.mode === 'time';
      put(part, 'role', time ? 'textbox' : 'combobox');
      put(part, 'aria-haspopup', time ? null : 'dialog');
      put(part, 'aria-controls', time ? null : cal.id);
      put(part, 'aria-expanded', time ? null : String(this.#open.value));
    });
    this.effect(() => { this.state('open', this.#open.value); });
    this.effect(() => { if (this.#open.value && !(this.editable && self.mode !== 'time')) this.#open.value = false; });

    // The calendar proposes nothing for the day it already shows, so a date alone (no time yet) is completed here, as a chosen day is: it writes the datetime.
    // A keydown a page cancelled before the calendar saw it (the calendar itself cancels the keys it takes, after this) is not a choice.
    // The calendar takes the key at its grid, after the nodes below it: a cancel at capture on the calendar or the grid, or on a node below the grid in either phase, is honoured; a bubble listener on the grid is not seen, even one that runs before the calendar's own.
    // The probe sits on the grid's child in the event's path (after every page listener there) and is removed after the dispatch.
    const cancelled = new WeakSet();
    this.listen(cal, 'keydown', (/** @type {Event} */ event) => {
      if (event.defaultPrevented) cancelled.add(event);
      const path = event.composedPath(), grid = path.find((n) => n instanceof Element && n.getAttribute('data-part') === 'grid' && cal.contains(n)), at = grid ? path.indexOf(grid) : -1;
      const below = at > 0 ? path[at - 1] : null;
      if (!below) return;
      const probe = (/** @type {Event} */ e) => { if (e.defaultPrevented) cancelled.add(e); };
      below.addEventListener('keydown', probe);
      setTimeout(() => below.removeEventListener('keydown', probe), 0);
    }, { capture: true });
    const again = (/** @type {Event} */ event) => {
      if (event.type === 'click' ? event.defaultPrevented : cancelled.has(event)) return;
      const cell = event.target instanceof Element ? event.target.closest('[data-date]') : null;
      if (!cell || !cal.contains(cell) || self.mode !== 'datetime' || cell.getAttribute('aria-selected') !== 'true' || cell.getAttribute('aria-disabled') === 'true') return;
      if (split('datetime', self.value, this.#clock).ok) return;
      this.#choose(/** @type {string} */ (cell.getAttribute('data-date')), event);
    };
    this.listen(cal, 'click', again);
    this.listen(cal, 'keydown', (/** @type {KeyboardEvent} */ event) => { if ((event.key === 'Enter' || event.key === ' ') && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) again(event); });

    // A day chosen in the calendar is refused there and proposed here: one change, heard from this element.
    this.listen(cal, 'beforechange', (/** @type {CustomEvent} */ event) => {
      if (event.target !== cal) return;
      event.stopPropagation();
      event.preventDefault();
      this.#choose(event.detail.value, event.detail.event);
    });

    // Open: the calendar in the top layer, anchored under the box, and one layer of the document's stack (Escape, a press outside, focus leaving).
    this.effect(() => {
      if (!this.#open.value) return;
      return untracked(() => {
        const release = anchorPopup(cal, this);
        const into = this.#into;
        this.#into = false;
        this.hold(showPopup(cal).catch(() => {}));
        if (!cal.matches(':popover-open')) { release(); this.#open.value = false; return; }
        // Each open shows the text's date, else today, wherever the person last moved the grid.
        /** @type {any} */ (cal).reveal?.();
        // showPopover() has run: the calendar is drawn now, so focus moves at once, not at the toggle (a key typed straight after the open must reach the days).
        // Capped before focus moves in, so the focused day is revealed in the calendar as it will stand (a capped one scrolls; L-519).
        pinRoom(this, cal, this);
        if (into) this.#focusCalendar();
        const undismiss = dismissable(cal, {
          anchor: this,
          onDismiss: (/** @type {string} */ reason) => { this.#open.value = false; if (reason === 'escape') part.focus(); },
        });
        return () => {
          undismiss();
          if (cal.matches(':popover-open')) cal.hidePopover();
          pinRoom(this, null);
          release();
        };
      });
    });
    this.listen(this, 'toggle', (/** @type {Event} */ event) => { if (event.target === cal) this.#live(); }, { capture: true });

    // A press in the box focuses the text and opens the calendar (on the trigger it closes an open one); a press in the calendar is its own.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      if (event.button !== 0 || this.isDisabled) return;
      const target = /** @type {Node} */ (event.target);
      // Readonly, a press on a day (a span that takes focus) must not take it from the text.
      if (cal.contains(target)) { if (!this.editable) event.preventDefault(); return; }
      if (target !== part) { event.preventDefault(); this.focus(); }
    });
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const target = /** @type {Node} */ (event.target);
      if (this.isDisabled || cal.contains(target)) return;
      this.#live();
      if (trigger.contains(target) && this.#open.peek()) { this.#open.value = false; return; }
      this.#show(false);
    });

    // Alt+Up closes from inside the calendar too (the calendar's own keys leave Alt alone).
    this.listen(cal, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.altKey && event.key === 'ArrowUp' && this.#open.peek()) { event.preventDefault(); this.#open.value = false; part.focus(); }
    });
    this.listen(this, 'keyup', (/** @type {KeyboardEvent} */ event) => { if (event.key === this.#held) this.#held = ''; });
    this.listen(part, 'blur', () => { this.#held = ''; });
    // A change of the clock (the provider's hourCycle, or a provider that arrives after the value was read) reads the value again: a time written in the
    // new clock's form (9:30 PM, once h12 applies) is ISO from then on, so a control is never valid with a value that is not ISO; a 24-hour clock reads a 12-hour time with its day period too, and a 12-hour clock a 24-hour time as ISO hh:mm (D142). The value is the same time, so nothing
    // fires. Showing the text again is the base's (UITextElement `#reshow`: at once, or at focusout while the person is typing) in mode time; in date and datetime mode the picker's own text stays as written (D140, D142), and an edit of it reads in either clock.
    // The same for the locale's dates: text the person typed under one form (24.12.2026, while dates were ISO) is read when the language's form applies, and ISO is read under both.
    // A write is canonical only (D130), so a value a script, an attribute or an agent wrote is kept as it is, at connect and on a later change too: only a value that is still what was typed is read.
    // Before the base's own listener reads the part (capture on the element), so the calendar's effect sees the text as typed.
    this.listen(this, 'input', (/** @type {Event} */ event) => {
      if (event.target !== part) return;
      this.#typed = part.textContent ?? '';
      // An Undo that brings back the text an erase took out gives back what that text stood for (D133).
      const gone = this.#erased;
      if (gone === NO_PAIR) return;
      if (/** @type {InputEvent} */ (event).inputType === 'historyUndo') { if (this.#typed === gone.text) { this.#wrote = gone; this.#erased = NO_PAIR; } }
      // A person who types that very text after the erase wrote it themselves: it is theirs to read (ISO), and no later Undo gives it the picker's date.
      else if (this.#typed === gone.text) this.#erased = NO_PAIR;
    }, { capture: true });
    this.effect(() => {
      const dates = this.locale.value.dates;
      const cycle = this.locale.value.hourCycle;
      untracked(() => {
        const seen = this.#datesSeen, cycled = this.#cycleSeen;
        this.#datesSeen = dates;
        // A change of dates keeps the pair only where the part still shows its text and the value is still its value: text typed meanwhile (ISO, after the form was off) is not what was written.
        if (seen !== null && seen !== dates && (this.#wrote.text !== (part.textContent ?? '') || this.#wrote.value !== self.value)) this.#wrote = NO_PAIR;
        this.#cycleSeen = cycle ?? '';
        if (self.mode !== 'time' && (seen === null || (seen === dates && (self.mode !== 'datetime' || cycled === (cycle ?? ''))) || self.value !== this.#typed)) return;
        const read = this.valueFor(self.value);
        if (read === self.value) return;
        self.value = read;
        // The base shows a value again when the text no longer reads as it, and this text still does: unless the person is typing in it (focusout then), it is shown now.
        if (document.activeElement !== part && part.childNodes.length <= 1 && this.valueFor(part.textContent ?? '') === read) part.textContent = this.textFor(read);
      });
    });
    this.listen(part, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || this.isDisabled || event.isComposing || event.keyCode === 229) return;
      if (event.ctrlKey || event.metaKey) return;
      this.#live();
      const open = this.#open.peek(), key = event.key;
      if ((key === 'Enter' || key === ' ') && this.#held === key) { event.preventDefault(); return; }
      // Enter commits and submits from the text: the calendar is closed first, so a form is not left behind with it open.
      if (key === 'Enter' && open && !event.altKey) this.#open.value = false;
      if (event.altKey) {
        if (key === 'ArrowDown') { event.preventDefault(); this.#show(true); }
        else if (key === 'ArrowUp' && open) { event.preventDefault(); this.#open.value = false; }
        return;
      }
      if (self.mode === 'time' && (key === 'ArrowUp' || key === 'ArrowDown')) { event.preventDefault(); this.#step(key === 'ArrowUp' ? 1 : -1, event); return; }
      if (key === 'ArrowDown') { event.preventDefault(); this.#show(true); }
    });
  }
}
