import { createRoot } from 'react-dom/client';
import App from './App';
const root=createRoot(document.getElementById('root')!);
if(new URLSearchParams(location.search).get('engine')==='benchmark'){
 void import('./Benchmark').then(({default:Benchmark})=>root.render(<Benchmark/>));
}else root.render(<App/>);
