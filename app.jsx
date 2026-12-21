import {landmarkViews} from './Landmarks.jsx';
import { FreeCamera } from './FreeCamera.jsx';
import { spans, springSite } from './bridges.js';
import { lotusView } from './Yudai.js';
import { autumnView } from './AutumnMoon.js';
import React, { Component, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';

import { Vector3 } from 'three';
import { Landscape, Causeway, seasons } from "./landscape.jsx";
import { periods } from './timeOfDay.js';
import { Sunrise, Sun, Sunset, Moon, ChevronRight, CircleHelp, Layers3, MapPin, Minus, Mountain, Plus, ScanLine, Waves, X } from 'lucide-react';
import { groups, places } from './data.js';
import { ground, height, loadElevation, paint, width } from './terrain.js';

const filters = [['all','全部'],['causeway','堤岸'],['island','三岛'],['scenery','十景'],['landmark','地标']];
const timeIcons = {dawn:Sunrise,day:Sun,dusk:Sunset,night:Moon};
const defaultMarkers = new Set(['broken','gushan','baidi','sudi','yang','zhao','xiaoying','huxin','ruan','leifeng','bao']);
const verticalScale = .34;

// Only override the parts of the environment associated with the view.
const scenery = {
  spring:{season:'春',time:'dawn',fit:.92},
  lotus:{season:'夏',fit:.65},
  moon:{season:'秋',time:'night',fit:.89},
  snow:{season:'冬',fit:1.55},
  fish:{offset:[31,44,-38]},
  oriole:{offset:[-53,28,19]},
  sunset:{time:'dusk',fit:.7},
  peaks:{offset:[94,65,86]},
  bell:{time:'dusk',offset:[-18,33,-65]},
  moons:{time:'night'}
};

function placeSubtitle([id,,group]){
  const scene=scenery[id];
  return [groups[group],scene?.season,periods[scene?.time]?.label].filter(Boolean).join(' · ');
}

function scenicView(id,landmarks){
  const {fit=1.15,offset}=scenery[id];
  const [,,,x,z]=places.find(place=>place[0]===id);
  let focus;
  if(id==='spring'){
    // Look through the open path from the east, towards the inscription.
    const c=Math.cos(springSite.yaw),s=Math.sin(springSite.yaw);
    focus=[x,3.21,z,9.4*s-3.28*c,1.14,9.4*c+3.28*s,1.01];
  }else if(id==='lotus') focus=lotusView;
  else if(id==='moon') focus=autumnView(window.innerWidth/window.innerHeight);
  else if(id==='snow') focus=[638,1.35,168,18,11,25];
  else if(id==='sunset') focus=landmarks.leifeng;
  else if(id==='moons') focus=landmarks.moons;
  else focus=[x,ground(x,z)*verticalScale+1.5,z,...offset];
  return {focus,portraitFit:fit,scenic:true};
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
  const markerNodes = useRef(new Map());
  const indexList = useRef(null);
  const image = useMemo(()=>paint(flat),[flat]);
  const active = places.find(place=>place[0]===selected);
  const filtered = places.filter(place=>filter==='all' || place[2]===filter);
  const markers = filtered.filter(place=>filter!=='all'||defaultMarkers.has(place[0])||place[0]===selected);
  const shownMarkers = active && !markers.includes(active) ? [...markers,active] : markers;
  const inspect = view => {
    setCommand({});
    setHelp(false);
    setPanel(false);
    setCloseUp(view);
  };
  const choose = id => {
    const span=spans.find(item=>item.id===id);
    const landmarks=landmarkViews();
    const focus=landmarks[id];
    const scene=scenery[id];
    if(scene?.season)setSeason(seasons.find(item=>item.name===scene.season));
    if(scene?.time)setPeriod(periods[scene.time]);
    if(!flat && scene) inspect(scenicView(id,landmarks));
    else if(!flat && focus) inspect({focus,portraitFit:id==='leifeng'?.7:id==='bao'?.58:1.15});
    else if(!flat && (span || id==='broken')) inspect(span || 'bridge');
    else {setCloseUp(false);setPanel(true);}
    setSelected(id);
  };
  useLayoutEffect(() => {
    if (indexList.current) indexList.current.scrollTop = 0;
  }, [filter, selected]);
  useEffect(()=>{
    const dismiss=event=>{
      if(event.key==='Escape'){setPanel(false);setHelp(false);}
    };
    window.addEventListener('keydown',dismiss);
    return ()=>window.removeEventListener('keydown',dismiss);
  },[]);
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
            <color attach="background" args={[period.horizon]}/>
            <fogExp2 attach="fog" args={[period.fog,period.density]}/>
            <Landscape {...{image,season,period}}/>
            <Causeway {...{season,period}}/>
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
          <button aria-expanded={panel} aria-controls="places" onClick={()=>{setPanel(!panel);setHelp(false);}}>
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
        <div className="map-tools">
          {help && <div className="help-pop">拖动平移，滚轮缩放。按住 Shift 拖动可旋转和俯仰。WASD 移动，E 升 Q 降。触屏用单指平移，双指左右旋转、上下俯仰，捏合缩放。</div>}
          <div className="tool-stack">
            <button aria-label="地图操作" aria-expanded={help} onClick={()=>setHelp(!help)}><CircleHelp size={18}/></button>
            <button type="button" title="放大" aria-label="放大" onClick={()=>issue('in')}><Plus size={19}/></button>
            <button type="button" title="缩小" aria-label="缩小" onClick={()=>issue('out')}><Minus size={19}/></button>
            <button type="button" title="回到全湖" aria-label="回到全湖" onClick={()=>issue('reset')}><ScanLine size={18}/></button>
          </div>
        </div>
        <div className="map-credit"><a href='https://www.openstreetmap.org/copyright' target='_blank' rel='noreferrer'>© OpenStreetMap</a>{elevationAvailable ? ' · AWS Terrain · 部分标记示意' : ' · 高程及部分标记示意'}</div>
      </section>

      <aside id="places" hidden={!panel} className={'sidebar '+(panel?'expanded':'')} aria-label="地图索引">
        <div className="side-top">
          <button className="close-panel" type="button" aria-label="收起地图索引" onClick={()=>setPanel(false)}><X size={21}/></button>
          <h2>景点</h2>
          <div className="filters" aria-label="景点分类">{filters.map(([key,label])=>
            <button type="button" key={key} aria-pressed={filter===key} onClick={()=>{setFilter(key);setSelected(null);}}>{label}</button>)}</div>
        </div>
        <div className="side-scroll" ref={indexList}>
          {active && <section className="detail">
            <button type="button" className="detail-close" aria-label="关闭景点介绍" onClick={()=>setSelected(null)}><X size={17}/></button>
            <span>{groups[active[2]]}</span><h3>{active[1]}</h3><p>{active[5]}</p>
          </section>}
          <div className="list-heading"><strong>地图地点</strong><span>{filtered.length} 处</span></div>
          {filtered.map(place=><button type="button" key={place[0]} onClick={()=>choose(place[0])}
            className={'place-row '+(selected===place[0]?'selected':'')} aria-pressed={selected===place[0]}>
            <span className={'place-icon '+place[2]}>{place[2]==='island'?<Waves size={17}/>:place[2]==='causeway'?<Layers3 size={16}/>:<MapPin size={16}/>}</span>
            <span className="place-text"><strong>{place[1]}</strong><small>{placeSubtitle(place)}</small></span><ChevronRight size={16}/>
          </button>)}
        </div>
        <footer className="side-footer"><span>湖面 6.38 km² · 景区 59.64 km² · 核心景区 33.23 km²</span></footer>
      </aside>
    </div>
  </main>;
}

const root = createRoot(document.getElementById('app'));
const render = elevationAvailable => root.render(<App elevationAvailable={elevationAvailable}/>);
loadElevation().then(() => render(true), () => render(false));
