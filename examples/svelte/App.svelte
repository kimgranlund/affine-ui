<script>
  let name = $state('Ada');
</script>

<ui-field label="Name">
  <ui-input value={name} onchange={(e) => (name = e.target.value)}></ui-input>
</ui-field>
<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events: ui-button is a button already -->
<ui-button variant="primary" onclick={() => (name = 'Ada')}>Reset</ui-button>
<output>Hello, {name}</output>
