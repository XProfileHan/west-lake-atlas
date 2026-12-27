export const groups = { scenery: '西湖十景', causeway: '西湖堤岸', island: '湖中三岛', bridge: '苏堤六桥', landmark: '沿湖地标' };

// Local +Z faces the outer lake from Gushan's southeast shore.
export const moonCourt={x:571.35,z:271.64,yaw:.833};
// Local +Z points towards the landward entrance, except at the moon court.
export const jixian={x:759.43,z:288.10,yaw:.39};
export const guanghua={x:523.77,z:300.95,yaw:Math.PI+.23};
// The park entrance fans out from the narrow trail to Gushan Road.
export function parkEdge(v){
  const t=Math.min(1,Math.max(0,(v-2.78)/2.26));
  return 2.31-.99*t*t*(3-2*t);
}
export function sitePoint({x,z,yaw},u,v){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return [x+u*c+v*s,z-u*s+v*c];
}
// A side of 8.68 atlas units corresponds to about 62 m. West, east, south.
export const stonePagodas=[[548.12,503.44],[556.8,503.44],[552.46,510.96]];
export const pagodaBearings=[-.55,.05,.10];
export const pagodaScale=.57;
// Trail on the eastern shore. Local +X follows the bank south, +Z faces water.
export const willowSite={x:674.35,z:445.08,yaw:-Math.acos(-.35)};
// Junction of the northern fish pond bridge and the island walk.
export const fishSite={x:499,z:600};
export const peonyHill={x:480,z:610,height:1.62};
// The mapped approach from Nanshan Road runs up the centre of the court.
export const jingci={x:604.82,z:632.85,y:2.52,yaw:.158};
export const belfry={x:-6.1,z:.55};
const jc=Math.cos(jingci.yaw),js=Math.sin(jingci.yaw);
export const templeWorld=(u,y,v)=>[jingci.x+u*jc+v*js,jingci.y+y,jingci.z-u*js+v*jc];
export const templeLocal=(x,z)=>[(x-jingci.x)*jc-(z-jingci.z)*js,(x-jingci.x)*js+(z-jingci.z)*jc];
const [bellX,,bellZ]=templeWorld(belfry.x,0,belfry.z);

// +u runs up the Bai Causeway towards Beishan Street. +v faces the outer lake.
export const duanqiao={x:638,z:168,yaw:.902};
export const snowSite=[10.56,-3.97];
export function bridgePoint(u,v){
  const {x,z,yaw}=duanqiao,c=Math.cos(yaw),s=Math.sin(yaw);
  return [x+c*u+s*v,z-s*u+c*v];
}

export const suBridges = [
  ['yingbo','映波桥','bridge',535.08,604.28,'苏堤六桥最南端，邻近花港观鱼。'],
  ['suolan','锁澜桥','bridge',506.4,542.325,'从苏堤南端向北数的第二座桥。'],
  ['wangshan','望山桥','bridge',487.215,472.34,'从苏堤南端向北数的第三座桥。'],
  ['yadi','压堤桥','bridge',469.385,394.57,'从苏堤南端向北数的第四座桥。'],
  ['dongpu','东浦桥','bridge',451.62,328.425,'从苏堤南端向北数的第五座桥。'],
  ['kuahong','跨虹桥','bridge',443.68,294.54,'苏堤六桥最北端，邻近曲院风荷。'],
];

export const places = [
  ['broken','断桥','landmark',duanqiao.x,duanqiao.z,'断桥位于白堤东端，一侧是北里湖，一侧是外西湖。沿白堤向西可到孤山。'],
  ['gushan','孤山','landmark',524,273,'孤山东接白堤，西连西泠桥。沿南麓的孤山路向西，左手是外西湖，右手依次是楼外楼和西泠印社的月洞门。'],
  ['guanghua','光华复旦','landmark',guanghua.x,guanghua.z,'孤山中山公园正对面的湖岸上，四柱三间的牌坊立在柳树之间。站在孤山路上，透过蓝底金字的匾额下方可以望见外西湖。'],
  ['bend','最美转角','landmark',480.1,296.4,'孤山路临近西泠桥的转弯处，悬铃木的枝干在路面上方交叠，走到弯道尽头，湖面和远山便出现在眼前。'],
  ['yuebo','月波亭','landmark',...sitePoint(moonCourt,-5.16,-2.37),'平湖秋月御书楼西侧，月波亭架在西曲桥头。沿水边走到亭旁，树下有一张朝向湖面的长椅。'],
  ['jixian','集贤亭','landmark',jixian.x,jixian.z,'湖滨一公园岸边，一道低矮的青石小堤通向水中的六角重檐亭。夏日，亭旁的荷叶间开着粉白相间的荷花。'],
  ['baidi','白堤','causeway',580,251,'白堤连接断桥和孤山，北侧是北里湖，南侧是外西湖。'],
  ['sudi','苏堤','causeway',478,433,'苏堤纵贯西湖西部，堤上自南向北依次为映波、锁澜、望山、压堤、东浦、跨虹六桥。'],
  ['yang','杨公堤','causeway',406,457,'杨公堤在苏堤以西，串起曲院风荷、茅家埠和浴鹄湾一带。'],
  ['zhao','赵公堤','causeway',361,341,'赵公堤在湖西，邻近曲院风荷与金沙港。'],
  ['xiaoying','小瀛洲','island',541,474,'小瀛洲位于外西湖西南部，岛内有水面。岛南的三座石塔是三潭印月的标志。'],
  ['huxin','湖心亭','island',548.8,360.9,'湖心亭在外西湖中部，位于小瀛洲东北、阮公墩以东。'],
  ['ruan','阮公墩','island',512,357,'阮公墩位于外西湖西部，介于苏堤和湖心亭之间。'],
  ['leifeng','雷峰塔','landmark',613,590,'雷峰塔位于西湖南岸夕照山，与北岸山脊上的保俶塔隔湖相望。'],
  ['bao','保俶塔','landmark',593,130,'保俶塔位于西湖北侧宝石山上，可与南岸雷峰塔对照观察。'],
  ['peony','牡丹亭','landmark',peonyHill.x,peonyHill.z,'红鱼池西侧的小丘上，重檐牡丹亭俯瞰花园。春天沿着卵石小径，可以看到红、粉、白等各色牡丹。'],
  ['spring','苏堤春晓','scenery',468.62,405.8,'压堤桥南侧，苏堤春晓御碑亭临西里湖而立。清晨沿堤北望，桃花和新绿的柳丝相间，隔着晨雾可见远山。'],
  ['lotus','曲院风荷','scenery',432,311,'曲院风荷位于苏堤北端以西。盛夏沿岳湖赏荷，向南可见金沙堤上的玉带桥。桥亭青瓦红柱，三孔桥身倒映在荷叶之间。'],
  ['moon','平湖秋月','scenery',moonCourt.x,moonCourt.z,'孤山东南角的水院临外西湖而建。御书楼前是伸入湖面的赏月平台，楼后曲桥环池，东接御碑亭，西邻月波亭。'],
  ['snow','断桥残雪','scenery',...bridgePoint(...snowSite),'雪后初晴，断桥向阳一侧先露出褐色桥面，白堤的雪线到这里仿佛断开。桥东北侧有御碑亭和临水的云水光中水榭。'],
  ['oriole','柳浪闻莺','scenery',willowSite.x,willowSite.z,'西湖东南岸，钱王祠附近的垂柳沿园路成林。春日清晨，黄莺在临水的柳枝上啼鸣。沿湖向南走几步，就能看见柳浪闻莺御碑亭。'],
  ['fish','花港观鱼','scenery',fishSite.x,fishSite.z,'苏堤南段西侧，红鱼池里的花木小岛把池水分成几湾。红鲤在曲桥下穿梭，池西的牡丹园依坡而建，春天沿小径上行可到牡丹亭。'],
  ['sunset','雷峰夕照','scenery',610,577,'从长桥一带隔湖西望，夕照山上，雷峰塔的层层飞檐映在晚霞里。落日沉向远山，湖上碎金随水波明灭。'],
  ['peaks','双峰插云','scenery',268,286,'标记位于洪春桥一带的碑亭附近。清晨从湖上西望，左为南高峰，右为北高峰。山腰的云雾随风聚散，两座峰顶时隐时现。'],
  ['bell','南屏晚钟','scenery',bellX,bellZ,'南屏山北麓，净慈寺的钟楼立在山门西侧。暮色里，木槌撞响铜钟，余音越过寺院的重檐，在山谷间回荡。'],
  ['moons','三潭印月','scenery',552.46,506,'小瀛洲南，三座石塔鼎足而立。中秋夜，烛光透过塔腹五孔上的薄纸，在湖面投下点点金光，与天上的明月相映。'],
  ...suBridges,
];

