import React from 'react';
import {createRoot} from 'react-dom/client';

async function start(){
  const legacy=location.hash.startsWith('#trip=')||location.hash==='#planner';
  const App=legacy?(await import('./App')).default:(await import('./Mobile')).default;
  if(legacy)await import('./style.css');
  createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
}
start();
