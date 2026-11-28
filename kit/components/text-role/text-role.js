// @ts-check
/**
 * <ui-text-role variant="caption">Updated 2 minutes ago</ui-text-role>
 * Text in one of the kit's type roles, as an element: A2UI's Text. The variant picks the role (body, caption, label, title,
 * subheading, heading, display); text-role.css sets the size, the line height, the weight and the colour from the
 * type tokens. The class only holds the attribute; it creates nothing, has no role and never moves the author's text.
 * The kit renders the text as written: no Markdown, no HTML from a string. A renderer that has Markdown parses it into elements first.
 */
import { UIElement } from '../../core/element.js';

export class UITextRole extends UIElement {
  static props = {
    variant: { type: String, values: ['body', 'caption', 'label', 'title', 'subheading', 'heading', 'display'], default: 'body' },
  };
}
