import { defineComponent } from '../../manifest.ts';

/** <ui-locale>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "locale",
  tag: "ui-locale",
  class: "UILocale",
  base: "UIElement",
  file: "locale.js",
  css: "locale.css",
  kinds: ["page"],
  summary: "A scope that gives the kit's own words, in the page's languages, to every element inside it.",
  use: "Wrap a page, or part of one, written as markup (an agent's output, an A2UI surface) to give the kit's words in its language; a script page may call provideLocale instead.",
  status: "experimental",
  props: [
    { name: "hourCycle", type: "enum", default: "inherit", values: ["inherit", "locale", "h12", "h23"], attribute: "hour-cycle", note: "The clock a time is shown in, inside it (ui-date-picker mode time and datetime); a 24-hour clock also reads a 12-hour time with its day period, with a colon or the language's own 12-hour separator, and a 12-hour clock a 24-hour time as ISO hh:mm.", purpose: "config", valueNotes: {
      inherit: "Provides none: the locale above it, else the language's own.",
      locale: "The language's own clock (en and ko 12-hour, de and fr 24-hour).",
      h12: "The 12-hour clock with the language's day periods (9:30 PM).",
      h23: "The 24-hour clock (21:30).",
    } },
    { name: "weekStart", type: "enum", default: "inherit", values: ["inherit", "0", "1", "2", "3", "4", "5", "6"], attribute: "week-start", note: "The weekday of the first column of a calendar inside it, 0 Sunday to 6 Saturday; a calendar's or date picker's own week-start wins. Inherit provides none: the locale above it, else 1, Monday.", purpose: "config", valueNotes: {
      inherit: "Provides none: the locale above it, else Monday.",
      "0": "Sunday first.", "1": "Monday first.", "2": "Tuesday first.", "3": "Wednesday first.", "4": "Thursday first.", "5": "Friday first.", "6": "Saturday first.",
    } },
    { name: "numbers", type: "enum", default: "inherit", values: ["inherit", "plain", "locale"], note: "The form of a ui-number's text inside it. Locale text is opt-in: without it a language's own sign never shows.", purpose: "config", valueNotes: {
      inherit: "Provides none: the locale above it, else plain.",
      plain: "The text is the value, with a decimal point, whatever the language.",
      locale: "The text shows the language's minus and decimal sign (2,5 under de) and reads text typed that way or in canonical form; no grouping is ever shown or read. The value stays canonical.",
    } },
    { name: "dates", type: "enum", default: "inherit", values: ["inherit", "iso", "locale"], note: "The form of a ui-date-picker's date text (modes date and datetime) inside it. Locale text is opt-in: without it the text is ISO.", purpose: "config", valueNotes: {
      inherit: "Provides none: the locale above it, else iso.",
      iso: "The text is the value, yyyy-mm-dd, whatever the language.",
      locale: "The text shows the date in the language's own order and separators (8.12.2026 under de, 12/8/2026 under en-US), Gregorian and in Latin digits in every language, and reads text typed that way or as ISO. The value stays yyyy-mm-dd.",
    } },
  ],
  children: [
    { part: "", by: "author", what: "The page, or a part of it.", count: "many" },
    { part: "phrases", by: "author", what: "A script of type application/json: one object keyed by language tag or \"*\", each mapping a phrase key to text with {param} holes, or to an object keyed by plural category.", accepts: ["text"], count: "optional", order: "first" },
  ],
  effects: [
    { on: "*", does: "Gives every element inside it its phrases, over any locale provided above, per language and per key" },
  ],
  events: [],
  states: [],
  provides: ["LocaleContext"],
  consumes: ["LocaleContext"],
  tokens: [],
  colors: [],
  properties: [],
  a11y: { role: null, name: "None.", keys: [] },
  example: "<ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"previousMonth\":\"Mois précédent\",\"nextMonth\":\"Mois suivant\",\"chooseDate\":\"Choisir une date\"}}</script><div lang=\"fr\"><ui-date-picker aria-label=\"Départ\"></ui-date-picker></div></ui-locale>",
  examples: [
    { title: "Numbers in the language's own form", markup: "<ui-locale numbers=\"locale\"><div lang=\"de\"><ui-number aria-label=\"Breite\" value=\"2.5\" step=\"0.5\"></ui-number></div></ui-locale>" },
    { title: "Dates in the language's own form", markup: "<ui-locale dates=\"locale\"><div lang=\"de\"><ui-date-picker aria-label=\"Abreise\" value=\"2026-12-08\"></ui-date-picker></div></ui-locale>" },
    { title: "A 24-hour clock and weeks starting on Sunday", markup: "<ui-locale hour-cycle=\"h23\" week-start=\"0\"><ui-date-picker aria-label=\"Start time\" mode=\"time\" placeholder=\"hh:mm\"></ui-date-picker><ui-calendar aria-label=\"Start day\"></ui-calendar></ui-locale>" },
    { title: "A second table inside the first, overriding one key", markup: "<ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"previousMonth\":\"Mois précédent\",\"nextMonth\":\"Mois suivant\"}}</script><div lang=\"fr\"><ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"nextMonth\":\"Mois prochain\"}}</script><ui-calendar aria-label=\"Départ\"></ui-calendar></ui-locale></div></ui-locale>" },
  ],
  rules: [
    { id: "locale-phrases-json", text: "The phrases part is a script of type application/json, parses, and maps language tags to objects of strings or of plural objects of strings." },
    { id: "locale-not-between", text: "A ui-locale does not sit between a kit element and its direct children or parts (ui-radio-group > ui-locale > ui-radio): the element reads its children by where they are." },
  ],
  counterExamples: [
    { title: "A plural phrase whose category is not text", markup: "<ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"items\":{\"one\":\"un\",\"other\":2}}}</script><ui-calendar aria-label=\"Départ\"></ui-calendar></ui-locale>", breaks: "locale-phrases-json", fix: "<ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"items\":{\"one\":\"un\",\"other\":\"deux\"}}}</script><ui-calendar aria-label=\"Départ\"></ui-calendar></ui-locale>" },
    { title: "A table with a trailing comma", markup: "<ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"nextMonth\":\"Suivant\",}}</script><ui-calendar aria-label=\"Départ\"></ui-calendar></ui-locale>", breaks: "locale-phrases-json", fix: "<ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"nextMonth\":\"Suivant\"}}</script><ui-calendar aria-label=\"Départ\"></ui-calendar></ui-locale>" },
    { title: "A locale between a radio group and its radios", markup: "<ui-radio-group aria-label=\"Role\"><ui-locale><ui-radio value=\"a\">A</ui-radio></ui-locale></ui-radio-group>", breaks: "locale-not-between", fix: "<ui-locale><ui-radio-group aria-label=\"Role\"><ui-radio value=\"a\">A</ui-radio></ui-radio-group></ui-locale>" },
  ],
  behaviour: [
    "The language is the nearest lang above whoever reads a phrase, never this element's own setting.",
    "The table's text is followed when edited, by a script or an agent streaming it; `settled` resolves once the new table is in force.",
    "A part that does not parse, or has the wrong shape, provides no phrases; what a locale above provides still shows through.",
    "hour-cycle and week-start are provided to every element inside, over a locale above it, and a change applies at once: a calendar redraws its first column, a time is read again in the new clock (a 12-hour text written under h23 becomes its ISO value, valid, as it does typed, since a 24-hour clock reads a 12-hour time with its day period, with a colon or the language's own 12-hour separator; a 24-hour text under h12 reads only as ISO hh:mm) and a time picker shows in it at once; while the person is typing in it the value is read at once and the text is rewritten when focus leaves, firing nothing. A datetime picker's own text stays as written when the clock changes, focused or not, and an edit of it reads in either clock. A page that provides none reads today's: the language's clock, Monday first.",
    "numbers is provided like the other two: a ui-number inside shows 2,5 for the value 2.5 under de when it is locale, reads \"3,75\" or \"3.75\" as 3.75, and keeps its value, its form value, its beforechange detail and what an agent reads canonical. A value a script writes is read as canonical text only: \"1,5\" written to value stays \"1,5\" and is badInput. A change applies at once, unless the person is typing (focusout then). A page that provides none, or plain, reads today's.",
    "dates is provided the same way: a ui-date-picker (mode date) inside shows 8.12.2026 for the value 2026-12-08 under de when it is locale, in the language's order, separators and padding, Gregorian and in Latin digits (fa and th too), and reads \"24.12.2026\", \"24.12.2026.\" or \"2026-12-24\" as 2026-12-24, with bidi marks removed. Its value, form value, beforechange detail, calendar and what an agent reads stay ISO; text that is no real date (31.02.2026) is kept and is badInput, and its message names the form (dd.mm.yyyy). A value a script writes is read as ISO only: \"24.12.2026\" written to value stays and is badInput. A change applies at once and a value the person typed is read again; unless the person is typing, the text shows the new form at once (at focusout while typing). Time is unchanged; datetime follows `dates` and `hour-cycle` (see ui-date-picker). A page that provides none, or iso, reads today's.",
    "A markup table holds strings only, no functions. It draws no box.",
  ],
  decisions: {
    "props.hourCycle": ["D142"],
    "props.numbers": ["D130"],
    "props.dates": ["D130"],
    "behaviour.hour-cycle and week-start": ["D142"],
  },
});
