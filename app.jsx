import {landmarkViews, sunsetView} from './Landmarks.jsx';
import { FreeCamera } from './FreeCamera.jsx';
import { spans, springSite } from './bridges.js';
import { lotusView } from './Yudai.js';
import { autumnView } from './AutumnMoon.js';
import { snowView } from './BrokenBridge.js';
import { willowView } from './WillowShore.js';
import { fishView } from './FishPond.js';
import { peaksView } from './TwinPeaks.jsx';
import { bellView } from './Jingci.jsx';
import { poolsView } from './ThreePools.jsx';
import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';

import { Vector3 } from 'three';
import { Landscape, Causeway, seasons } from "./landscape.jsx";
import { periods, leifengDusk, peakLight, jingciDusk, poolsNight } from './timeOfDay.js';
import { Sunrise, Sun, Sunset, Moon, CircleHelp, Layers3, Minus, Mountain, Plus, ScanLine, Volume2, VolumeX } from 'lucide-react';
import { places } from './data.js';
import { PlaceIndex } from './PlaceIndex.jsx';
import { ground, height, loadElevation, paint, width } from './terrain.js';

const timeIcons = {dawn:Sunrise,day:Sun,dusk:Sunset,night:Moon};
const defaultMarkers = new Set(['broken','gushan','baidi','sudi','yang','zhao','xiaoying','huxin','ruan','leifeng','bao']);
const verticalScale = .34;

// Only override the parts of the environment associated with the view.
const scenery = {
  spring:{season:'春',time:'dawn',fit:.92},
  lotus:{season:'夏',fit:.65},
  moon:{season:'秋',time:'night',fit:.89},
  snow:{season:'冬',time:'day',fit:1.13},
  oriole:{season:'春',time:'dawn',fit:.36},
  fish:{season:'春',time:'day',fit:.39},
  sunset:{time:'dusk',fit:.34,lighting:{dusk:leifengDusk}},
  peaks:{time:'dawn',fit:.34,lighting:peakLight,panorama:{max:1.24}},
  bell:{time:'dusk',fit:.34,lighting:{dusk:jingciDusk},panorama:{view:bellView}},
  moons:{season:'秋',time:'night',fit:.34,lighting:{night:poolsNight},panorama:{view:poolsView}}
};

function scenicView(id,landmarks){
  const {fit=1.15,offset,lighting,panorama}=scenery[id];
  const [,,,x,z]=places.find(place=>place[0]===id);
  let focus;
  if(id==='spring'){
    // Look through the open path from the east, towards the inscription.
    const c=Math.cos(springSite.yaw),s=Math.sin(springSite.yaw);
    focus=[x,3.21,z,9.4*s-3.28*c,1.14,9.4*c+3.28*s,1.01];
  }else if(id==='lotus') focus=lotusView;
  else if(id==='moon') focus=autumnView(window.innerWidth/window.innerHeight);
  else if(id==='snow') focus=snowView(window.innerWidth/window.innerHeight);
  else if(id==='oriole') focus=willowView(window.innerWidth/window.innerHeight);
  else if(id==='fish') focus=fishView(window.innerWidth/window.innerHeight);
  else if(id==='sunset') focus=sunsetView(window.innerWidth/window.innerHeight);
  else if(id==='peaks') focus=peaksView(window.innerWidth/window.innerHeight);
  else if(id==='bell') focus=bellView(window.innerWidth/window.innerHeight);
  else if(id==='moons') focus=poolsView(window.innerWidth/window.innerHeight);
  else focus=[x,ground(x,z)*verticalScale+1.5,z,...offset];
  return {focus,portraitFit:fit,scenic:true,lighting,panorama};
}

function Marker({ place, selected, onSelect }) {
  return <button type="button" className={'pin '+place[2]+(selected ? ' active' : '')}
    aria-pressed={selected} onClick={() => onSelect(place[0])}>
    <span className="pin-dot"/><span>{place[1]}</span>
  </button>;
}

function ProjectMarkers({ markerNodes, markers }) {

  const point = useMemo(() => new Vector3(), []);
  const positions = useMemo(() => markers.map(place =>
    [place[0], place[3], ground(place[3],place[4])*verticalScale+({leifeng:16,bao:15,huxin:7}[place[0]]??5), place[4]]), [markers]);
  useFrame(({ camera, size }) => {
    for (const [id,x,y,z] of positions) {
      const node = markerNodes.current.get(id);
      if (!node) continue;
      point.set(x,y,z).project(camera);
      node.style.transform = 'translate(' + (point.x+1)*size.width/2 + 'px,' + (1-point.y)*size.height/2 + 'px)';
      node.style.visibility = Math.abs(point.z) < 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1 ? 'visible' : 'hidden';
    }
  });
  return null;
}

class MapBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function FlatMap({ image, markers, selected, onSelect, command }) {
  const [zoom,setZoom] = useState(1);
  const [pan,setPan] = useState([0,0]);
  const drag = useRef(null);
  useEffect(() => {
    if (!command.action) return;
    if(command.action === 'reset') {
      setZoom(1);
      setPan([0,0]);
    } else setZoom(value=>Math.min(3,Math.max(.65,value*(command.action === 'in' ? 1.25 : .8))));
  },[command]);
  return <div className="flat" onPointerDown={event=>{
    if (event.target.closest('button')) return;
    drag.current = [event.clientX-pan[0],event.clientY-pan[1]];
    event.currentTarget.setPointerCapture(event.pointerId);
  }} onPointerMove={event=>{
    if(drag.current) setPan([event.clientX-drag.current[0],event.clientY-drag.current[1]]);
  }} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
    <div className="flat-sheet" style={{transform:'translate('+pan[0]+'px,'+pan[1]+'px) scale('+zoom+')'}}>
      <img src={image.toDataURL()} alt="西湖地形示意图" draggable="false"/>
      {markers.map(place=><div className="flat-pin" key={place[0]} style={{left:place[3]/width*100+'%',top:place[4]/height*100+'%'}}>
        <Marker place={place} selected={selected===place[0]} onSelect={onSelect}/>
      </div>)}
    </div>
    <span className="flat-notice">当前使用二维地图</span>
  </div>;
}

function useSiteAudio(active,level){
  const ref=useRef(null),quiet=useRef(false);
  const [playing,setPlaying]=useState(false);
  const play=()=>{
    ref.current.volume=level;
    ref.current.play().catch(()=>setPlaying(false));
  };
  useEffect(()=>{
    const track=ref.current;
    if(!active){track.pause();return}
    const visibility=()=>{
      if(document.hidden)track.pause();
      else if(!quiet.current)play();
    };
    document.addEventListener('visibilitychange',visibility);
    return ()=>document.removeEventListener('visibilitychange',visibility);
  },[active]);
  return {
    ref,playing,
    events:{onPlaying:()=>setPlaying(true),onPause:()=>setPlaying(false)},
    enter(){
      ref.current.currentTime=0;
      if(!quiet.current)play();
    },
    toggle(){
      quiet.current=playing;
      if(playing)ref.current.pause();else play();
    }
  };
}

function App({ elevationAvailable }) {
  const [season,setSeason] = useState(seasons[0]);
  const [period,setPeriod] = useState(periods.day);
  const [closeUp,setCloseUp] = useState(false);
  const [filter,setFilter] = useState('all');
  const [selected,setSelected] = useState(null);
  const [panel,setPanel] = useState(false);
  const [help,setHelp] = useState(false);
  const [command,setCommand] = useState({});
  const [flat,setFlat] = useState(false);
  const inWillows=selected==='oriole'&&!!closeUp&&!flat;
  const inTemple=selected==='bell'&&!!closeUp&&!flat;
  const birds=useSiteAudio(inWillows,.68);
  const bell=useSiteAudio(inTemple,.73);
  const sound=inWillows?birds:inTemple?bell:null;
  const soundLabel=(sound?.playing?'关闭':'播放')+(inTemple?'钟声':'莺鸣');
  const lighting=closeUp?.lighting?.[period.id]??period;
  const markerNodes = useRef(new Map());
  const indexButton = useRef(null);
  const image = useMemo(()=>paint(flat),[flat]);
  const active = places.find(place=>place[0]===selected);
  const shownMarkers = places.filter(([id,,category])=>filter==='all'
    ? defaultMarkers.has(id)||id===selected : category===filter);
  const closeIndex = () => {
    setPanel(false);
    indexButton.current?.focus({preventScroll:true});
  };
  const inspect = view => {
    setCommand({});
    setHelp(false);
    if(panel)closeIndex();
    setCloseUp(view);
  };
  const choose = id => {
    const span=spans.find(item=>item.id===id);
    const landmarks=landmarkViews();
    const focus=landmarks[id];
    const scene=scenery[id];
    // Play in the selection gesture so touch browsers can grant playback.
    if(id==='oriole'&&!flat)birds.enter();
    if(id==='bell'&&!flat)bell.enter();
    if(scene?.season)setSeason(seasons.find(item=>item.name===scene.season));
    if(scene?.time)setPeriod(periods[scene.time]);
    if(!flat && scene) inspect(scenicView(id,landmarks));
    else if(!flat && focus) inspect({focus,portraitFit:{leifeng:.7,bao:.58,peony:.59}[id]??1.15});
    else if(!flat && (span || id==='broken')) inspect(span || 'bridge');
    else {setCloseUp(false);setPanel(true);}
    setSelected(id);
  };
  useEffect(()=>{
    const dismiss=event=>{
      if(event.key==='Escape'){if(panel)closeIndex();setHelp(false);}
    };
    window.addEventListener('keydown',dismiss);
    return ()=>window.removeEventListener('keydown',dismiss);
  },[panel]);
  const issue = action => {
    if (action==='reset'){
      setCloseUp(false);
      // Avoid stacking a scenic label on its landmark in the default overview.
      if(filter==='all' && active?.[2]==='scenery')setSelected(null);
    }
    setCommand({action});
  };
  const fallback = <div ref={node=>{if(node) setFlat(true);}}><FlatMap {...{image,selected,command}} markers={shownMarkers} onSelect={choose}/></div>;

  return <main className="shell" data-period={period.id} data-season={season.name}>
    <div className="workspace">
      <section className="map" aria-label="西湖交互地图">
        <MapBoundary fallback={fallback}>
          <Canvas orthographic frameloop="always" dpr={[1,1.75]} camera={{near:.1,far:3500,position:[520,765,1030]}}>
            <color attach="background" args={[lighting.horizon]}/>
            <fogExp2 attach="fog" args={[lighting.fog,lighting.density]}/>
            <Landscape image={image} season={season} period={lighting}/>
            <Causeway season={season} period={lighting} birdsong={birds.ref} bell={bell.ref}/>
            <FreeCamera {...{command,closeUp}}/>
            <ProjectMarkers markerNodes={markerNodes} markers={shownMarkers}/>
          </Canvas>
        </MapBoundary>
        {!flat && !closeUp && <div className="marker-layer">
          {shownMarkers.map(place=><div key={place[0]} ref={node=>{
            if (node) markerNodes.current.set(place[0],node);
            else markerNodes.current.delete(place[0]);
          }} data-place={place[0]} className={'projected-marker '+(selected===place[0]?'selected':'')}>
            <div className={'map-marker '+(filter==='all' && !['broken','sudi','xiaoying','leifeng'].includes(place[0]) && selected!==place[0] ? 'secondary' : '')}>
              <Marker place={place} selected={selected===place[0]} onSelect={choose}/>
            </div>
          </div>)}
        </div>}

        <header className="brand">
          <Mountain size={21} strokeWidth={1.6}/><h1>西湖图志</h1>
          <button ref={indexButton} aria-expanded={panel} aria-controls="places" onClick={()=>{setPanel(!panel);setHelp(false);}}>
            <Layers3 size={16}/>景点
          </button>
        </header>
        <div className="environment">
          <div className="seasons" role="group" aria-label="季节">{seasons.map(item=>
            <button key={item.name} aria-pressed={season===item} onClick={()=>setSeason(item)}>{item.name}</button>)}</div>
          <div className="times" role="group" aria-label="时间">
            {Object.values(periods).map(item=>{
              const Icon=timeIcons[item.id];
              return <button key={item.id} aria-pressed={period===item} onClick={()=>setPeriod(item)}>
                <Icon size={16} aria-hidden="true"/>{item.label}
              </button>;
            })}
          </div>
        </div>
        <audio ref={birds.ref} {...birds.events} preload="none" loop src={import.meta.env.BASE_URL+'willow-orioles.mp3'}/>
        <audio ref={bell.ref} {...bell.events} preload="none" loop src={import.meta.env.BASE_URL+'nanping-bell.mp3'}/>
        <div className="map-tools">
          {help && <div className="help-pop">拖动平移，滚轮缩放。按住 Shift 拖动可旋转和俯仰。WASD 移动，E 升 Q 降。触屏用单指平移，双指左右旋转、上下俯仰，捏合缩放。</div>}
          <div className="tool-stack">
            {sound&&<button type="button" title={soundLabel} aria-label={soundLabel}
              onClick={sound.toggle}>{sound.playing?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>}
            <button aria-label="地图操作" aria-expanded={help} onClick={()=>setHelp(!help)}><CircleHelp size={18}/></button>
            <button type="button" title="放大" aria-label="放大" onClick={()=>issue('in')}><Plus size={19}/></button>
            <button type="button" title="缩小" aria-label="缩小" onClick={()=>issue('out')}><Minus size={19}/></button>
            <button type="button" title="回到全湖" aria-label="回到全湖" onClick={()=>issue('reset')}><ScanLine size={18}/></button>
          </div>
        </div>
        <div className="map-credit"><a href='https://www.openstreetmap.org/copyright' target='_blank' rel='noreferrer'>© OpenStreetMap</a>{elevationAvailable ? ' · AWS Terrain · 部分标记示意' : ' · 高程及部分标记示意'}</div>
      </section>

      <PlaceIndex open={panel} {...{filter,setFilter,active,scenery,choose}} onClose={closeIndex}
        clearSelection={closeUp?null:()=>setSelected(null)}/>
    </div>
  </main>;
}

const root = createRoot(document.getElementById('app'));
const render = elevationAvailable => root.render(<App elevationAvailable={elevationAvailable}/>);
loadElevation().then(() => render(true), () => render(false));
