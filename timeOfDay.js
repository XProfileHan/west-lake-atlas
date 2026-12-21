import {Color,Vector3} from 'three';

// In map coordinates east is +X and south is +Z. These are art-directed
// lighting presets, independent of the viewer's clock and selected season.
function period(id,label,options){
  const result={id,label,...options,moon:Number(id==='night'),sun:new Vector3(...options.sun).normalize()};
  for(const key of ['horizon','zenith','cloud','sunlight','air','mist','landLight','waterLight']){
    result[key]=new Color(options[key]);
  }
  return result;
}

export const periods={
  dawn:period('dawn','清晨',{
    sun:[1,.146,.18],sunlight:'#ffcb8c',intensity:1.76,lowSun:.82,
    ambient:'#c9dffb',fill:1.52,ground:'#a19c97',
    horizon:'#ffddc6',zenith:'#84a7cc',cloud:'#ffe5d8',
    fog:'#c4cfdc',density:.0071,air:'#8ba7c0',mist:'#f0ebea',
    landLight:'#c5d5e6',waterLight:'#adcae2',
    lamps:0,lampColor:'#c5c8bd',windowColor:'#a4adb3'
  }),
  day:period('day','白天',{
    sun:[.50,.90,.64],sunlight:'#fff8e8',intensity:1.75,lowSun:0,
    ambient:'#f2f7ff',fill:2.07,ground:'#a7ac9e',
    horizon:'#dde4ee',zenith:'#9bbae1',cloud:'#ecf0f7',
    fog:'#c1cfde',density:.0057,air:'#6c849f',mist:'#e6ebf5',
    landLight:'#ffffff',waterLight:'#ffffff',
    lamps:0,lampColor:'#dfdac5',windowColor:'#bec1bb'
  }),
  dusk:period('dusk','黄昏',{
    sun:[-1,.176,.26],sunlight:'#ff9a4d',intensity:2.18,lowSun:1,
    ambient:'#b5b3d8',fill:1.27,ground:'#a67664',
    horizon:'#ffa466',zenith:'#766d9a',cloud:'#ffbb91',
    fog:'#d29988',density:.0055,air:'#895f70',mist:'#ffd1a6',
    landLight:'#e59e78',waterLight:'#d79d94',
    lamps:.48,lampColor:'#ffc685',windowColor:'#e8b177'
  }),
  night:period('night','夜晚',{
    sun:[.69,.45,-.78],sunlight:'#8abaff',intensity:.65,lowSun:0,
    ambient:'#91bbff',fill:.72,ground:'#7e8796',
    horizon:'#19293b',zenith:'#070f1e',cloud:'#233650',
    fog:'#18293f',density:.0057,air:'#1e2b3f',mist:'#354154',
    landLight:'#506382',waterLight:'#3c5e7e',
    lamps:1,lampColor:'#ffcf81',windowColor:'#ffd48a'
  })
};

// Shared by the sky, water, terrain, roads and instanced vegetation.
export const lightingShader=`
  struct Daylight {
    vec3 sun, sunlight, horizon, zenith, cloud, air, mist, landLight, waterLight;
    float lowSun, lamps, moon;
  };
  uniform Daylight daylight;
`;
