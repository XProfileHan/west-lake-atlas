import {jixian,guanghua,moonCourt,sitePoint} from './data.js';

// Widen the field of view in portrait mode without backing through a tree.
function across(site,target,eye,lens,fit){
  return aspect=>{
    const [x,z]=sitePoint(site,target[0],target[2]);
    const [px,pz]=sitePoint(site,eye[0],eye[2]);
    return [x,target[1],z,px-x,eye[1]-target[1],pz-z,lens*Math.min(1,aspect/fit)];
  };
}
const view=fn=>({fit:.32,panorama:{view:fn}});
export const shoreViews={
  // Approach Lou Wai Lou from the park. Keep the selected season and time.
  gushan:view(aspect=>[505.2,1.19,300.84,11.9,-.12,-.06,Math.min(1.09,aspect*1.19)]),
  jixian:{...view(across(jixian,[-.18,2.04,0],[-2.36,1.86,7.76],.94,.94)),season:'夏'},
  guanghua:view(across(guanghua,[0,1.78,0],[.36,2.12,7.16],.772,1.26)),
  yuebo:view(across(moonCourt,[-7.86,2.18,-3.13],[-13.41,1.67,4.57],.926,1.27)),
  bend:view(aspect=>[482,1.74,299.48,9.8,-.98,1.22,Math.min(1.17,aspect*1.68)])
};
