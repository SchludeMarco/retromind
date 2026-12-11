import React from 'react';
import ReactDOM from 'react-dom/client';
import { ZeitachseApp } from './ZeitachseApp';

// /zeitachse on its own (a direct link). Inside the Zeitreise the same
// component opens as a layer from the controls (App.tsx), so music keeps playing.
const root = document.getElementById('root');
if (!root) throw new Error('Could not find root element to mount to');

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <ZeitachseApp />
  </React.StrictMode>
);
