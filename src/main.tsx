import React from 'react';
import {createRoot} from 'react-dom/client';

const root=createRoot(document.getElementById('root')!);
let current='';
async function start(){
  const legacy=location.hash.startsWith('#trip=')||location.hash==='#planner';
  const mode=legacy?'legacy':location.hash==='#partner'?'partner':'mobile';
  if(current&&current!==mode){location.reload();return}
  current=mode;
  const App=legacy?(await import('./App')).default:mode==='partner'?(await import('./Partner')).default:(await import('./Mobile')).default;
  if(legacy)await import('./style.css');
  root.render(<React.StrictMode><App/></React.StrictMode>);
}
window.addEventListener('hashchange',start);
start();
