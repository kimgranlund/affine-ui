import { definePattern } from '../../manifest.ts';

/** <form class="form">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "form",
  summary: "A form laid out as a column: fields and field groups a group-gap apart, an optional error summary, the actions last. As wide as its parent, or narrow.",
  use: "For a form of several fields and field groups, with an optional error summary first and its actions last. Add data-width=\"narrow\" when it asks for a few short answers, such as a sign-in, and stands on a wide page.",
  status: "experimental",
  element: "form",
  selector: "form.form",
  css: "form.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "ui-field and ui-field-group elements, in a column." },
    { part: "error", by: "author", what: "A p marked data-part=\"error\", with role=\"alert\", after the fields. Optional; its text is the critical colour." },
    { part: "actions", by: "author", what: "A div marked data-part=\"actions\", last, holding ui-button elements in a row (one of them type=\"submit\")." },
  ],
  tokens: ["--levels-group-gap","--control-row-gap","--layout-measure"],
  colors: ["--color-critical"],
  properties: [
    { name: "--pattern-form-gap", default: "var(--levels-group-gap, 1.1875em)" },
    { name: "--pattern-form-actions-gap", default: "var(--control-row-gap, 0.875em)" },
    { name: "--pattern-form-error-fg", default: "var(--color-critical, indianred)" },
    { name: "--pattern-form-narrow-max-width", default: "calc(var(--layout-measure, 44em) * 3 / 4)", note: "data-width=\"narrow\": the most it is wide, three quarters of the measure, 33F (462px at 14px text). It is under a column of prose, whole at every whole text size, and wider than a phone held upright, so there the form still reaches both margins; at half the measure it stopped short of one." },
  ],
  a11y: { role: "form", name: "From aria-label or aria-labelledby; without one it is not a landmark.", keys: ["Enter (the browser's: submits from a text control)"] },
  example: "<form class=\"form\" aria-label=\"Sign in\"><ui-field label=\"Email\" layout=\"hidden\"><ui-input name=\"email\" type=\"email\" placeholder=\"Email\" required><ui-icon name=\"envelope-simple\"></ui-icon></ui-input></ui-field><div data-part=\"actions\"><ui-button type=\"submit\" variant=\"primary\">Sign in</ui-button></div></form>",
  examples: [
    { title: "With an error summary", markup: "<form class=\"form\" aria-label=\"Sign in\"><ui-field label=\"Email\" layout=\"hidden\"><ui-input name=\"email\" type=\"email\" placeholder=\"Email\" required><ui-icon name=\"envelope-simple\"></ui-icon></ui-input></ui-field><p data-part=\"error\" role=\"alert\">The email or the password is wrong.</p><div data-part=\"actions\"><ui-button type=\"submit\" variant=\"primary\">Sign in</ui-button></div></form>" },
    { title: "Narrow, for a few short answers on a wide page", markup: "<form class=\"form\" data-width=\"narrow\" aria-label=\"Sign in\"><ui-field label=\"Email\"><ui-input name=\"email\" type=\"email\" required></ui-input></ui-field><ui-field label=\"Company\"><ui-input name=\"company\"></ui-input></ui-field><div data-part=\"actions\"><ui-button type=\"submit\" variant=\"primary\">Sign in</ui-button></div></form>" },
  ],
  notes: [
    "The label layout of the fields is ui-field-group's; this pattern only spaces them.",
    "data-width=\"narrow\" keeps the form at most three quarters of the measure wide and never wider than its parent, at the parent's start edge (the right one under right to left); the fields fill it. With no data-width, or any other value, it is as wide as its parent. The pattern does not centre it."
  ],
});
