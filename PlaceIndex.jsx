import React,{useLayoutEffect,useRef,useState} from 'react';
import {Bridge,ChevronDown,ChevronRight,MapPin,Sunset,Trees,Waves,X} from 'lucide-react';
import {groups,places} from './data.js';
import {periods} from './timeOfDay.js';

const sections=[
  ['scenery','十景',Sunset,2],
  ['causeway','堤岸',Trees,4],
  ['island','三岛',Waves,3],
  ['bridge','六桥',Bridge,3],
  ['landmark','地标',MapPin,3]
].map(([id,label,Icon,columns])=>({
  id,label,Icon,columns,items:places.filter(place=>place[2]===id)
}));
const filters=[{id:'all',label:'全部',items:places},...sections];

function PlaceSection({section,compact,active,scenery,choose,expanded,toggle,clearSelection}){
  const {id,Icon,items}=section;
  const columns=compact?section.columns:1;
  const current=items.indexOf(active);
  const endOfRow=Math.min(items.length,Math.ceil((current+1)/columns)*columns);
  const listId='places-'+id;

  return <section className="place-group" aria-label={groups[id]}>
    {compact&&<h3>
      <button className="group-toggle" type="button" aria-expanded={expanded} aria-controls={listId}
        onClick={toggle}>
        <Icon size={17} strokeWidth={1.65} aria-hidden="true"/>
        {groups[id]}
        <span className="group-count" aria-hidden="true">{items.length}</span>
        <ChevronDown size={15} aria-hidden="true"/>
      </button>
    </h3>}
    <div id={listId} hidden={compact&&!expanded} className="place-grid" style={{'--columns':columns}}>
      {items.map(([key,name],i)=>{
        const scene=scenery[key];
        const hint=scene&&[scene.season,periods[scene.time]?.label].filter(Boolean).join(' · ');
        const selected=i===current;
        const description=[!compact&&hint&&'hint-'+key,selected&&'place-description'].filter(Boolean).join(' ');
        return <React.Fragment key={key}>
          <button type="button" className="place-row" aria-pressed={selected} aria-label={name}
            aria-describedby={description||undefined} onClick={()=>choose(key)}>
            {(id==='scenery'||(!compact&&id==='bridge'))&&<span className="place-number" aria-hidden="true">{String(i+1).padStart(2,'0')}</span>}
            <span>{name}</span>
            {!compact&&hint&&<small id={'hint-'+key}>{hint}</small>}
            {!compact&&<ChevronRight size={15} aria-hidden="true"/>}
          </button>
          {i+1===endOfRow&&<div className="place-description">
            <p id="place-description">{active[5]}</p>
            {clearSelection&&<button type="button" aria-label="关闭景点介绍" onClick={clearSelection}>
              <X size={15} aria-hidden="true"/>
            </button>}
          </div>}
        </React.Fragment>;
      })}
    </div>
  </section>;
}

export function PlaceIndex({open,filter,setFilter,active,scenery,choose,onClose,clearSelection}){
  const list=useRef(null);
  const controls=useRef(null);
  const [expanded,setExpanded]=useState('scenery');
  const all=filter==='all';
  const category=filters.find(item=>item.id===filter);
  useLayoutEffect(()=>{
    if(open)controls.current.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  },[open]);
  useLayoutEffect(()=>{
    if(!open)return;
    if(all&&active)setExpanded(active[2]);
    else list.current.scrollTop=0;
  },[open,filter,active]);
  useLayoutEffect(()=>{
    if(!open)return;
    const row=list.current.querySelector('.place-row[aria-pressed="true"]');
    if(row&&(!all||expanded===active[2]))row.scrollIntoView({block:'center'});
    else if(all&&expanded)list.current.querySelector('.group-toggle[aria-expanded="true"]')?.closest('section').scrollIntoView({block:'nearest'});
  },[open,filter,active,expanded]);

  return <aside id="places" hidden={!open} className="sidebar" aria-label="景点索引">
    <div className="side-top">
      <h2>{all?'景点索引':groups[filter]}</h2>
      <span className="place-count" aria-live="polite">{category.items.length} 处</span>
      <button className="close-panel" type="button" aria-label="收起景点索引" onClick={onClose}>
        <X size={19} aria-hidden="true"/>
      </button>
    </div>
    <div className="filters" role="group" aria-label="景点分类" ref={controls}>
      {filters.map(({id,label})=><button type="button" key={id} aria-pressed={filter===id}
        onClick={()=>setFilter(id)}>{label}</button>)}
    </div>
    <div className={'side-scroll '+(all?'compact':'filtered')} ref={list}>
      {(all?sections:[category]).map(section=><PlaceSection key={section.id} compact={all}
        expanded={section.id===expanded} toggle={()=>setExpanded(expanded===section.id?null:section.id)}
        {...{section,active,scenery,choose,clearSelection}}/>)}
      {all&&<footer className="side-footer">湖面 6.38 km² · 景区 59.64 km² · 核心景区 33.23 km²</footer>}
    </div>
  </aside>;
}
