import { useState } from 'react';

export default function App() {
  const [name, setName] = useState('Ada');
  return (
    <>
      <ui-field label="Name">
        <ui-input value={name} onChange={(e) => setName(e.target.value)} />
      </ui-field>
      <ui-button variant="primary" onClick={() => setName('Ada')}>Reset</ui-button>
      <output>Hello, {name}</output>
    </>
  );
}
