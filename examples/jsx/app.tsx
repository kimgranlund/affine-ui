import { mount } from 'affine-ui/core/jsx.js';
import 'affine-ui/components/button/button.define.js';
import 'affine-ui/components/field/field.define.js';
import 'affine-ui/components/input/input.define.js';

const view = (
  <form>
    <ui-field label="Email">
      <ui-input type="email" name="email" />
    </ui-field>
    <ui-button variant="primary" type="submit" on:click={() => console.log('saved')}>
      Save
    </ui-button>
  </form>
);

mount(view, document.body);
