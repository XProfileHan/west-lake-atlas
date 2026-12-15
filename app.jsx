import { spans } from './bridges.js';
import React, { Component, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { MOUSE, TOUCH, Vector3 } from 'three';
import { Landscape, Causeway, seasons } from "./landscape.jsx";
import { Sun, Moon, ChevronRight, CircleHelp, Compass, Layers3, MapPin, Minus, Mountain, Plus, ScanLine, Waves, X } from 'lucide-react';
import { groups, places } from './data.js';
import { ground, height, loadElevation, paint, width } from './terrain.js';

const filters = [['all','全部'],['causeway','堤岸'],['island','三岛'],['scenery','十景'],['landmark','地标']];
const defaultMarkers = new Set(['broken','gushan','baidi','sudi','yang','zhao','xiaoying','huxin','ruan','leifeng','bao']);
const center = [520, 0, 410];

const verticalScale = .34;
const metersPerUnit = 7.5;

function Marker({ place, selected, onSelect }) {
  return <button type="button" className={'pin '+place[2]+(selected ? ' active' : '')}
    aria-pressed={selected} onClick={() => onSelect(place[0])}>
    <span className="pin-dot"/><span>{place[1]}</span>
  </button>;
}

function ProjectMarkers({ markerNodes, markers }) {

  const point = useMemo(() => new Vector3(), []);
  const positions = useMemo(() => markers.map(place =>
    [place[0], place[3], ground(place[3],place[4])*verticalScale+5, place[4]]), [markers]);
  useFrame(({ camera, size }) => {
    for (const [id,x,y,z] of positions) {
      const node = markerNodes.current.get(id);
      if (!node) continue;
      point.set(x,y,z).project(camera);
      node.style.transform = 'translate(' + (point.x+1)*size.width/2 + 'px,' + (1-point.y)*size.height/2 + 'px)';
      node.style.visibility = Math.abs(point.x) < 1 && Math.abs(point.y) < 1 ? 'visible' : 'hidden';
    }
  });
  return null;
}

function CameraControls({ mode, command, heading, scale, closeUp }) {
  const { camera, size, invalidate } = useThree();
  const controls = useRef(null);
  const base = Math.min(size.width/520,size.height/510)*.94;
  const latest = useRef(base);
  latest.current = base;

  useFrame(() => {
    if (!scale.current) return;
    const target = 86 * metersPerUnit / camera.zoom;
    const distance = [20000,10000,5000,2000,1000,500,200,100,50].find(step => step <= target) ?? 50;
    scale.current.style.setProperty('--scale-width', distance / metersPerUnit * camera.zoom + 'px');
    scale.current.textContent = (distance >= 1000 ? distance/1000+' km' : distance+' m');
  });

  useLayoutEffect(() => {
    const orbit = controls.current;
    if (closeUp?.id) {
      const {x,z,yaw}=closeUp;
      orbit.target.set(x,1,z);
      camera.position.set(x+850*Math.sin(yaw+.17),355,z+850*Math.cos(yaw+.17));
      camera.zoom=Math.min(size.width/32,size.height/23);
      camera.updateProjectionMatrix();
      orbit.update();
      invalidate();
      return;
    }
    if (closeUp==='mountain') {
      orbit.target.set(537,13,145);
      camera.position.set(630,734,946);
      camera.zoom=Math.max(size.height/178,Math.min(size.width/161,size.height/139));
      camera.updateProjectionMatrix();
      orbit.update();
      invalidate();
      return;
    }
    if (closeUp) {
      orbit.target.set(638,1.35,168);
      camera.position.set(1220,338,940);
      camera.zoom = Math.min(size.width/38,size.height/23);
      camera.updateProjectionMatrix();
      orbit.update();
      invalidate();
      return;
    }
    orbit.target.set(...center);
    camera.position.set(520, mode === 'top' ? 1000 : 765, mode === 'top' ? 410.01 : 1030);
    camera.zoom = latest.current;
    camera.updateProjectionMatrix();
    orbit.update();
    invalidate();
  }, [camera,mode,closeUp,invalidate,size.width,size.height]);

  useEffect(() => {
    if (!command.action) return;
    const orbit = controls.current;
    if (command.action === 'reset') {
      orbit.target.set(...center);
      camera.position.set(520,mode === 'top' ? 1000 : 765,mode === 'top' ? 410.01 : 1030);
      camera.zoom = latest.current;
    } else {
      camera.zoom = Math.max(latest.current*.47,Math.min(latest.current*55,camera.zoom*(command.action === 'in' ? 1.25 : .8)));
    }
    camera.updateProjectionMatrix();
    orbit.update();
    invalidate();
  }, [command,camera,mode,invalidate]);

  return <OrbitControls ref={controls} makeDefault enableRotate={mode === 'perspective'} minZoom={base*.47}
    onChange={() => heading.current?.style.setProperty('--heading', controls.current.getAzimuthalAngle()+'rad')}
    mouseButtons={{LEFT:mode==='top'?MOUSE.PAN:MOUSE.ROTATE,MIDDLE:MOUSE.DOLLY,RIGHT:MOUSE.PAN}}
    touches={{ONE:mode==='top'?TOUCH.PAN:TOUCH.ROTATE,TWO:TOUCH.DOLLY_PAN}}
    maxZoom={base*55} maxPolarAngle={Math.PI*.40} minPolarAngle={0} enableDamping={false} screenSpacePanning/>;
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
  const [night,setNight] = useState(false);
  const [closeUp,setCloseUp] = useState(false);
  const [filter,setFilter] = useState('all');
  const [mode,setMode] = useState('perspective');
  const [selected,setSelected] = useState(null);
  const [panel,setPanel] = useState(false);
  const [help,setHelp] = useState(false);
  const [command,setCommand] = useState({});
  const [flat,setFlat] = useState(false);
  const heading = useRef(null);
  const scale = useRef(null);
  const markerNodes = useRef(new Map());
  const indexList = useRef(null);
  const image = useMemo(paint,[]);
  const active = places.find(place=>place[0]===selected);
  const filtered = places.filter(place=>filter==='all' || place[2]===filter);
  const markers = filtered.filter(place=>filter!=='all'||defaultMarkers.has(place[0])||place[0]===selected);
  const shownMarkers = active && !markers.includes(active) ? [...markers,active] : markers;
  const inspect = view => {
    setCommand({});
    setMode('perspective');
    setPanel(false);
    setCloseUp(view);
  };
  const choose = id => {
    const span=spans.find(item=>item.id===id);
    if(span && !flat) inspect(span);
    else {setCloseUp(false);setPanel(true);}
    setSelected(id);
  };
  useLayoutEffect(() => {
    if (indexList.current) indexList.current.scrollTop = 0;
  }, [filter, selected]);
  const issue = action => {
    if (action==='reset') setCloseUp(false);
    setCommand({action});
  };
  const switchMode = next => {setCloseUp(false);setCommand({});setMode(next);};
  const fallback = <div ref={node=>{if(node) setFlat(true);}}><FlatMap {...{image,selected,command}} markers={shownMarkers} onSelect={choose}/></div>;

  return <main className="shell" data-night={night} data-season={season.name}>
    <header className="masthead">
      <div className="brand-icon"><Mountain size={22} strokeWidth={1.5}/></div>
      <div className="brand">西湖图志 <span>WEST LAKE ATLAS</span></div>
      <div className="mast-separator"/>
      <span className="page-name">地形总览</span>
      <button type="button" className="help-button" aria-expanded={help} onClick={()=>setHelp(!help)}>
        <CircleHelp size={17}/><span>地图操作</span>
      </button>
      {help && <div className="help-pop"><strong>地图操作</strong><p>斜视下拖动可旋转，右键或双指拖动可平移。俯视下拖动可平移。滚轮或双指捏合可缩放。点选标记查看景点。</p></div>}
    </header>

    <div className="workspace">
      <section className="map" aria-label="西湖交互地图">
        <MapBoundary fallback={fallback}>
          <Canvas orthographic frameloop="always" dpr={[1,1.75]} camera={{near:.1,far:3500,position:[520,765,1030]}}>
            <color attach="background" args={[night?'#162739':'#c4c7a8']}/>
            <Landscape {...{image,season,night}}/>
            <Causeway {...{season,night}}/>
            <CameraControls {...{mode,command,heading,scale,closeUp}}/>
            <ProjectMarkers markerNodes={markerNodes} markers={shownMarkers}/>
          </Canvas>
        </MapBoundary>
        {!flat && !closeUp && <div className="marker-layer">
          {shownMarkers.map(place=><div key={place[0]} ref={node=>{
            if (node) markerNodes.current.set(place[0],node);
            else markerNodes.current.delete(place[0]);
          }} className={'projected-marker '+(selected===place[0]?'selected':'')}>
            <div className={'map-marker '+(filter==='all' && !['broken','sudi','xiaoying','leifeng'].includes(place[0]) && selected!==place[0] ? 'secondary' : '')}>
              <Marker place={place} selected={selected===place[0]} onSelect={choose}/>
            </div>
          </div>)}
        </div>}

        <div className="map-heading"><span className="location"><MapPin size={14}/> 浙江 · 杭州</span><h1>{closeUp?.name || (closeUp==='mountain'?'宝石山':closeUp?'断桥':'西湖地形图')}</h1><p>{closeUp?.id?'苏堤六桥 · 示意模型':closeUp==='mountain'?'西湖北岸':closeUp?'白堤东端':'三面云山一面城'}</p></div>
        <div className="view-switch" aria-label="地图视角">
          <button type="button" aria-pressed={mode==='top'} onClick={()=>switchMode('top')}><Layers3 size={15}/>俯视</button>
          <button type="button" aria-pressed={mode==='perspective'} disabled={flat} onClick={()=>switchMode('perspective')}><Mountain size={15}/>斜视</button>
        </div>
        <div className="environment">
          <div role="group" aria-label="季节">{seasons.map(item=>
            <button key={item.name} aria-pressed={season===item} onClick={()=>setSeason(item)}>{item.name}</button>)}</div>
          <div role="group" aria-label="时间">
            <button aria-pressed={!night} onClick={()=>setNight(false)}><Sun size={15}/>白天</button>
            <button aria-pressed={night} onClick={()=>setNight(true)}><Moon size={15}/>夜晚</button>
          </div>
          {!flat && <button className="inspect" onClick={()=>inspect(closeUp?false:'bridge')}>
            {closeUp?'返回全湖':'近看断桥'}
          </button>}
          {!flat && !closeUp && <>
            <button className="inspect" onClick={()=>choose(spans[0].id)}>苏堤六桥</button>
            <button className="inspect" onClick={()=>inspect('mountain')}>近看宝石山</button>
          </>}
          {closeUp?.id && <select aria-label="选择苏堤桥梁" value={closeUp.id}
            onChange={event=>choose(event.target.value)}>
            {spans.map(span=><option key={span.id} value={span.id}>{span.name}</option>)}
          </select>}
        </div>
        <div className="map-tools">
          <button ref={heading} className="north" type="button" aria-label="重置地图方向" title="重置地图方向" onClick={()=>issue('reset')}><span>北</span><Compass size={24}/></button>
          <div className="tool-stack">
            <button type="button" title="放大" aria-label="放大" onClick={()=>issue('in')}><Plus size={19}/></button>
            <button type="button" title="缩小" aria-label="缩小" onClick={()=>issue('out')}><Minus size={19}/></button>
            <button type="button" title="回到全湖" aria-label="回到全湖" onClick={()=>issue('reset')}><ScanLine size={18}/></button>
          </div>
        </div>
        <div className="map-legend"><span><i/>水域</span><span><i/>山地</span><span><i/>堤岸</span></div>
        {mode==='top' && !flat && <span ref={scale} className="map-scale" aria-label="近似比例尺"/>}
        <div className="map-credit"><a href='https://www.openstreetmap.org/copyright' target='_blank' rel='noreferrer'>© OpenStreetMap</a>{elevationAvailable ? ' · AWS Terrain · 部分标记示意' : ' · 高程及部分标记示意'}</div>
        <button type="button" className="show-panel" aria-expanded={panel} onClick={()=>setPanel(!panel)}><Layers3 size={18}/> {panel ? '收起地图索引' : '打开地图索引'}</button>
      </section>

      <aside className={'sidebar '+(panel?'expanded':'')} aria-label="地图索引">
        <div className="side-top">
          <div className="side-kicker"><Layers3 size={15}/> 地图索引</div>
          <button className="close-panel" type="button" aria-label="收起地图索引" onClick={()=>setPanel(false)}><X size={21}/></button>
          <h2>湖山一览</h2>
          <p>选择景点，查看它与湖岸、堤桥和岛屿的位置关系。</p>
          <div className="stats">
            <div><strong>6.38</strong><span>湖面 km²</span></div>
            <div><strong>4</strong><span>主要堤岸</span></div>
            <div><strong>3</strong><span>湖中岛屿</span></div>
          </div>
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
            <span className="place-text"><strong>{place[1]}</strong><small>{groups[place[2]]}</small></span><ChevronRight size={16}/>
          </button>)}
        </div>
        <footer className="side-footer"><span>景区 59.64 km² · 核心景区 33.23 km²</span></footer>
      </aside>
    </div>
  </main>;
}

const root = createRoot(document.getElementById('app'));
const render = elevationAvailable => root.render(<App elevationAvailable={elevationAvailable}/>);
loadElevation().then(() => render(true), () => render(false));






