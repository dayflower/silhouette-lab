import {formOf} from '../common/random.js'
import {contour,turn,corner,oval,pierced} from '../common/geometry.js'
import {CROP,tufts,horn} from './parts.js'

// Raise a swept spur between two positions on one segment of a path.
// The foot of its tip lies at a third position, which may precede the segment.
function spur(a,i,from,to,foot,height){
  const mix=(u,v,t)=>[0,1].map(k=>u[k]+(v[k]-u[k])*t)
  const split=([q0,q1,q2,q3],t)=>{
    const u=mix(q0,q1,t),m=mix(q1,q2,t),v=mix(q2,q3,t),l=mix(u,m,t),r=mix(m,v,t),q=mix(l,r,t)
    return [[q0,u,l,q],[q,r,v,q3]]
  }
  const curve=[a.segments[i-1][2],...a.segments[i]]
  const [before]=split(curve,from),[,after]=split(curve,to),p0=before[3],p1=after[0]
  const dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),at=(t,out)=>[p0[0]+dx*t+dy/l*-out,p0[1]+dy*t+dx/l*out]
  const lean=(foot-from)/(to-from),tip=at(lean,height)
  // The trailing edge is hollow and the leading edge is full.
  a.segments.splice(i,1,before.slice(1),
    [at(.22,height*.12),at(lean*.5+.16,height*.5),tip],
    [at(lean*.6+.3,height*.95),at(.8,height*.5),p1],after.slice(1))
}

// Local outlines of the whale heads: a flat rorqual, a blunt sperm whale and a round beluga.
// Each lists the upper jaw from crown to gum, the lower jaw from gum to pouch,
// the rim and lower edge of the pleats, where the belly meets the crop,
// and the blowhole with the direction of its spout.
const whaleHeads=[{
  upper:[[134,96],[92,90],[48,95],[22,112],[25,123],[58,122],[92,136]],
  lower:[[84,169],[44,166],[15,163],[9,174],[22,200],[58,226]],
  rim:[[26,170],[54,176],[88,180]],pouch:[[26,196],[58,220]],belly:108,blow:[122,102,.5,.08]
},{
  upper:[[138,88],[92,71],[42,70],[17,92],[20,134],[58,140],[92,147]],
  lower:[[86,168],[60,167],[38,167],[32,174],[44,187],[80,210]],
  rim:[[48,174],[64,177],[90,181]],pouch:[[48,181],[82,204]],belly:124,blow:[50,82,1,-.3]
},{
  upper:[[136,86],[100,77],[64,91],[50,118],[34,136],[64,137],[92,146]],
  lower:[[86,168],[62,167],[42,166],[37,174],[50,193],[80,218]],
  rim:[[54,174],[68,177],[90,181]],pouch:[[54,187],[82,212]],belly:120,blow:[112,90,.7,.02]
}]

// A whale shows its whole body with the mouth agape and the tail behind it.
export function whale(p){
  const kind=formOf(p.headForm),shape=whaleHeads[kind],pose=formOf(p.poseForm)
  const pivot=[150,172],hinge=[112,160],d=8*p.depth,j=10*p.jaw,c=8*p.chest,b=8*p.brow
  const gape=.17*(p.mouth+1),k=7*p.hook
  // Longer jaws stretch away from the hinge.
  const reach=([x,y])=>[x-.15*p.length*Math.max(0,112-x),y]
  const head=pt=>turn(pt,pivot,.12*p.pitch+(pose===2?.27:0),1+.08*p.size)
  // Both jaws swing away from the corner of the mouth.
  const upper=(pt,amount=1)=>head(turn(reach(pt),hinge,gape*.85*amount))
  const lower=(pt,amount=1)=>head(turn(reach(pt),hinge,-gape*.6*amount))
  // Ease the pouch toward the common bottom crop without crossing it.
  const pouched=(pt,limit,amount)=>{
    const [x,y]=lower(pt,amount),over=Math.max(0,y-limit+18)
    return [x,limit-18+over*18/(18+over)]
  }
  const down=([x,y],v)=>[x,y+v],[u0,u1,u2,u3,u4,u5,u6]=shape.upper,[l0,l1,l2,l3,l4,l5]=shape.lower

  // The tail is raised, trails behind or balances a rearing head.
  const stock=[[236,134-13*p.tail],[222,194-10*p.tail],[240,160-12*p.tail]][pose]
  // Broad fins need more distance from the back.
  if(formOf(p.flukeForm)===1)stock[0]+=[14,0,8][pose]
  const angle=[.12,1.12,.5][pose]+[.1,-.16,-.12][pose]*p.tail,w=(formOf(p.flukeForm)===2?16:9)+2.5*p.neck,span=36+9*p.fluke
  const tail=(u,v)=>turn([stock[0]+u,stock[1]+v],stock,angle)
  const finned=formOf(p.flukeForm)
  // Without a fin, the body tapers into a long winding tail like that of a serpent.
  const serpent=()=>{
    const near=[],far=[],n=8,length=160+28*p.fluke
    let [x,y]=stock
    for(let i=0;i<n;i++){
      const t=i/n,a=angle*(1-t)+.65*Math.sin(2*Math.PI*t)-.25*t,s=Math.sin(a),c=Math.cos(a),r=w*(1-t)**.75
      // Points bunch up on the inside of the first bend.
      if(i!==1&&i!==2)near.push([x+c*r,y+s*r])
      far.unshift([x-c*r,y-s*r])
      x+=s*length/n
      y-=c*length/n
    }
    return [...near,[x,y,1],...far]
  }
  // Forked fins are compact, or broad with long tips.
  const fluke=finned===2?serpent():[
    [[w+3,-6],[span,-36,1],[span*.45,-31],[0,-20,1],[-span*.45,-31],[-span,-36,1],[-w-3,-6]],
    [[w+3,-8],[span*.75,-27],[span*1.2,-54,1],[span*.5,-50],[0,-31,1],[-span*.5,-50],[-span*1.2,-54,1],[-span*.75,-27],[-w-3,-8]]
  ][finned].map(([u,v,mark])=>mark?corner(tail(u,v)):tail(u,v))
  if(finned<2){fluke.unshift(tail(w,14));fluke.push(tail(-w,14))}
  const flank=[[[207+c*.5,226+c*.5],[232+c*.4,184]],[[188+c*.4,237],[206,221+c*.3]],[[207+c*.5,228+c*.4],[230+c*.4,192]]][pose]
  const rump=[[201-p.neck*3,168-5*p.posture],[188,166-6*p.posture],[202-p.neck*3,170-5*p.posture]][pose]
  const back=[[172,128],[168,130],[182,130]][pose].map((v,i)=>i?v-9*p.posture:v)
  const crown=upper(down(u0,-b*.6),.4)
  const left=shape.belly+(pose===2?12:0),right=pose===1?160:166
  const body=contour('body',[crown,upper(down(u1,-b-d*.5)),upper(down(u2,-d)),
    upper(down(u3,k*.5-d*.4)),upper(down(u4,k)),upper(down(u5,d*.3)),upper(u6,.9),corner(head(hinge)),
    lower(l0),lower(l1),lower(l2),lower(l3),pouched(down(l4,j*.6),220),pouched(down(l5,j),240,.6),
    [left,CROP,1],[right,CROP,1],...flank,...fluke,rump,back])
  // The belly meets the crop along a horizontal tangent.
  body.segments[13][1]=[left-16,CROP]
  body.segments[15][0]=[right+(pose===1?12:20),CROP]

  // A sickle fin or a row of knuckles rises from the finished back.
  const fin=formOf(p.finForm),ridge=body.segments.length-2
  // A raised tail leaves less room for the fin.
  if(fin===1)spur(body,ridge+1,.06,.66,pose===1?-.08:.12,pose===1?27:19)
  else if(fin===2){
    spur(body,ridge+1,.52,.8,.6,7)
    spur(body,ridge+1,.12,.42,.2,8)
    spur(body,ridge,.6,.92,.68,7)
  }

  // Throat pleats run between the rim of the lower jaw and its pouch.
  const pleated=formOf(p.pleatForm),rows=Math.round(4+1.5*p.pleats)-(pleated===2?1:0)
  const holes=[oval('body',...head([126,143]),4.2,3.4)]
  const rim=[...shape.rim.map((q,i)=>lower(q,i===2?.8:1)),head([124,186])]
  const pouch=[pouched(down(shape.pouch[0],j*.6),215),pouched(down(shape.pouch[1],j),234,.6),[left-3,239],[150,240]]
  if(pleated)for(let i=0;i<rows;i++){
    const f=(i+.8)/(rows+.6),line=rim.map((q,n)=>[0,1].map(m=>q[m]+(pouch[n][m]-q[m])*f))
    // Short grooves stop below the corner of the mouth.
    const [q0,q1,q2,q3]=pleated===1?line:[line[0],...[.45,.95].map(t=>[0,1].map(m=>line[0][m]+(line[1][m]-line[0][m])*t)),[0,1].map(m=>line[1][m]+(line[2][m]-line[1][m])*.5)]
    holes.push(contour('body',[corner(q0),down(q1,1.3),down(q2,1.3),corner(q3),down(q2,-1.3),down(q1,-1.3)]))
  }
  pierced(body,...holes)

  // The spout is absent or rises from the blowhole as a pair, a fountain or a fan.
  const form=formOf(p.crestForm,4),l=78+20*p.crestLength,[bx,by,follow,aim]=shape.blow,lean=aim+.22*p.angle,curl=2.5+.5*p.curve
  const jet=(turned,length,width,bend)=>horn(upper([bx,by-b*.7-d*.3],follow),lean+turned,length,width,bend)
  const crest=form===0?[]:form===1?[jet(-.1,l,7,-curl),jet(.1,l,7,curl)]:
    form===2?[jet(0,l*.85,8,.3*p.curve),jet(-.12,l*.88,6,-curl),jet(.12,l*.88,6,curl)]:
    [-2,-1,0,1,2].map(i=>jet(i*.16,l*(.86-.03*Math.abs(i)),5,i*.36*curl))

  // A bare mouth, baleen on the upper jaw, or teeth and tusks on both jaws.
  const coat=formOf(p.coat,4),length=([0,24,12,20][coat]+[0,6,3,4][coat]*p.volume)*(coat>1?.8+.12*(p.mouth+1):1)
  const width=[0,3.6,5,5.5][coat]+[0,.6,.8,1][coat]*p.volume-[0,.8,1,1.4][coat]*p.spike,slant=.2*p.flow
  const mane=coat?tufts(body,4.3,coat===3?6.2:6.7,{count:[0,13,8,4][coat],length,width,lean:-slant,bend:.04}):[]
  if(coat>1)mane.push(...tufts(body,coat===3?8.1:7.5,9.7,{count:coat===3?3:7,length:length*.85,width,lean:slant,bend:-.04}))
  return {body,parts:[...crest,...mane],
    inactive:[...form?[]:['crestLength','angle','curve'],...coat?[]:['volume','spike','flow'],...pleated?[]:['pleats']],
    L:{crown,snout:upper(u3),corner:head(hinge),chin:lower(l3),back,tail:tail(0,0)}}
}
