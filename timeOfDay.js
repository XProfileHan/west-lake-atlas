import {Color,Vector3} from 'three';

// In map coordinates east is +X and south is +Z. These are art-directed
// lighting presets, independent of the viewer's clock and selected season.
function period(id,label,options){
  const result={id,label,afterglow:0,peaks:0,pools:0,...options,moon:Number(id==='night'),sun:new Vector3(...options.sun).normalize()};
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

// Changqiao looks west across the inlet. Keep the sun fixed in the world,
// just north of the pagoda in this view, even if the visitor turns away.
export const leifengDusk=period('dusk','黄昏',{
  sun:[-1,.253,.309],sunlight:'#ff9a51',intensity:1.58,lowSun:1,afterglow:1,
  ambient:'#a6a1bf',fill:.68,ground:'#815552',
  horizon:'#ffc185',zenith:'#535277',cloud:'#ff9963',
  fog:'#cf796b',density:.0038,air:'#955465',mist:'#ffc58a',
  landLight:'#484560',waterLight:'#977080',
  lamps:.19,lampColor:'#ffbb78',windowColor:'#79412b'
});

// Long westward sightlines need less uniform haze in front of the moving
// banks of cloud. Manual changes keep the same mountain weather.
export const peakLight=Object.fromEntries(Object.entries(periods).map(([id,light])=>[
  id,{...light,peaks:1,density:.00124,...(id==='dawn'?{
    horizon:new Color('#ffc993'),zenith:new Color('#649cb9'),cloud:new Color('#fff5e6'),
    fog:'#adc9d4',air:new Color('#477699'),mist:new Color('#edeeed'),
    landLight:new Color('#7c98a8'),waterLight:new Color('#7d9fab'),
    sun:new Vector3(.73,.33,-.69).normalize(),sunlight:new Color('#ffd6a2'),intensity:1.65
  }:{})}
]));

// Grazing light on the open side of the belfry, shortly after the lamps come on.
export const jingciDusk=period('dusk','黄昏',{
  sun:[-.94,.22,-.48],sunlight:'#ffad65',intensity:2.12,lowSun:1,
  ambient:'#c2c5e1',fill:1.52,ground:'#cf9378',
  horizon:'#ffac68',zenith:'#646199',cloud:'#ffb890',
  fog:'#cf9282',density:.0083,air:'#996477',mist:'#ffd1b2',
  landLight:'#ac7c73',waterLight:'#be939a',
  lamps:.76,lampColor:'#ffb354',windowColor:'#ffe8a6'
});

// Mid-Autumn from Xiaoying Island, looking out over the southern lake.
export const poolsNight=period('night','夜晚',{
  sun:[.94,.46,.14],sunlight:'#bcdfff',intensity:1.68,lowSun:0,pools:1,
  ambient:'#abceff',fill:1.05,ground:'#9d99a5',
  horizon:'#7c85a1',zenith:'#061533',cloud:'#314675',
  fog:'#152847',density:.0057,air:'#233a60',mist:'#5a76a6',
  landLight:'#304c70',waterLight:'#2d537e',
  lamps:1,lampColor:'#ffd38c',windowColor:'#ffcf7e'
});

// Shared by the sky, water, terrain, roads and instanced vegetation.
export const lightingShader=`
  struct Daylight {
    vec3 sun, sunlight, horizon, zenith, cloud, air, mist, landLight, waterLight;
    float lowSun, lamps, moon, afterglow, peaks, pools;
  };
  uniform Daylight daylight;
`;
