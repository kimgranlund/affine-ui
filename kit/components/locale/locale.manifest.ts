import { defineComponent } from '../../manifest.ts';

/** <ui-locale>. Authoring and consuming rules: ../../CLAUDE.md */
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
  props: [],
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
    { title: "A second table inside the first, overriding one key", markup: "<ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"previousMonth\":\"Mois précédent\",\"nextMonth\":\"Mois suivant\"}}</script><div lang=\"fr\"><ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"nextMonth\":\"Mois prochain\"}}</script><ui-calendar aria-label=\"Départ\"></ui-calendar></ui-locale></div></ui-locale>" },
  ],
  rules: [
    { id: "locale-phrases-json", text: "The phrases part is a script of type application/json, parses, and maps language tags to objects of strings or of plural objects of strings." },
    { id: "locale-not-between", text: "A ui-locale does not sit between a kit element and its direct children or parts (ui-radio-group > ui-locale > ui-radio): the element reads its children by where they are." },
  ],
  counterExamples: [
    { title: "A table with a trailing comma", markup: "<ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"nextMonth\":\"Suivant\",}}</script><ui-calendar aria-label=\"Départ\"></ui-calendar></ui-locale>", breaks: "locale-phrases-json", fix: "<ui-locale><script type=\"application/json\" data-part=\"phrases\">{\"fr\":{\"nextMonth\":\"Suivant\"}}</script><ui-calendar aria-label=\"Départ\"></ui-calendar></ui-locale>" },
    { title: "A locale between a radio group and its radios", markup: "<ui-radio-group aria-label=\"Role\"><ui-locale><ui-radio value=\"a\">A</ui-radio></ui-locale></ui-radio-group>", breaks: "locale-not-between", fix: "<ui-locale><ui-radio-group aria-label=\"Role\"><ui-radio value=\"a\">A</ui-radio></ui-radio-group></ui-locale>" },
  ],
  behaviour: [
    "The language is the nearest lang above whoever reads a phrase, never this element's own setting.",
    "The table's text is followed when edited, by a script or an agent streaming it; `settled` resolves once the new table is in force.",
    "A part that does not parse, or has the wrong shape, provides no phrases; what a locale above provides still shows through.",
    "A markup table holds strings only, no functions. It draws no box.",
  ],
});
