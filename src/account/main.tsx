import {createRoot} from 'react-dom/client';
import Portal from './Portal';
import Pilot from './Pilot';
createRoot(document.getElementById('root')!).render(import.meta.env.MODE==='pilot'?<Pilot/>:<Portal/>);
