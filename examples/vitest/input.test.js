import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';

test('an input commits what is typed, at control height', async () => {
  document.body.style.fontSize = '14px';
  document.body.innerHTML = '<ui-field label="Name"><ui-input></ui-input></ui-field>';
  const input = document.querySelector('ui-input');
  const committed = [];
  input.addEventListener('change', () => committed.push(input.value));
  expect(input.value).toBe('');
  await userEvent.type(input.querySelector('[data-part="text"]'), 'Grace{Enter}');
  expect(committed).toEqual(['Grace']);
  expect(input.getBoundingClientRect().height).toBe(30);
});
