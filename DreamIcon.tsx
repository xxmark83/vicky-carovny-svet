import {dreamIcons} from './dreamIcons';


export function DreamIcon({name}:{name:typeof dreamIcons[number]}){
 const i=dreamIcons.indexOf(name);
 return <span aria-hidden="true" className="dream-icon" style={{backgroundPosition:(i%6)*20+'% '+Math.floor(i/6)*20+'%'}}/>;
}
