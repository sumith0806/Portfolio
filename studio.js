const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
function menuState(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open',open);
}
menu.onclick = () => menuState(!nav.classList.contains('open'));
document.addEventListener('click', e => {
  if(!menu.contains(e.target)) menuState(false);
});
document.addEventListener('keydown', e => {
  if(e.key==='Escape' && nav.classList.contains('open')) {
    menuState(false);
    menu.focus();
  }
});
const header=document.querySelector('header');
function scrollState(){header.classList.toggle('solid',scrollY>28)}
window.addEventListener('scroll',scrollState,{passive:true});scrollState();
const pause=document.querySelector('#pause');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let stopped=motion.matches;
const refresh=[];
function toggle(stop){
  stopped=stop;
  pause.textContent=stop?'▶':'Ⅱ';
  pause.setAttribute('aria-label',stop?'Play animation':'Pause animation');
  refresh.forEach(fn=>fn());
}
toggle(stopped);
pause.onclick=()=>toggle(!stopped);
motion.addEventListener('change',e=>toggle(e.matches));

(function(T){
let seed=128;
function rand(){return (seed=seed*16807%2147483647)/2147483647}
const {sin,cos,PI}=Math;
const isMobile=innerWidth<=850||matchMedia('(pointer: coarse)').matches;
function points(parent,data,colors,size,opacity=1){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(data,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mat=new T.PointsMaterial({vertexColors:true,size,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false});
  parent.add(new T.Points(g,mat));
}
const V=T.Vector3;
  function finish(kind,u){
    return new T.ShaderMaterial({
      uniforms:{...u,kind:{value:kind}},
      vertexShader:`varying vec3 P,N,L;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          L=position;N=normalMatrix*normal;P=p.xyz;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`varying vec3 P,N,L;uniform float time,kind,day;
        float panel(float x,float w,float f){return 1.-smoothstep(w,w+f,abs(x));}
        void main(){
          vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);
          float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
          float x=r.x+.19*r.y+.16*sin(3.*r.z+time*.3);
          float y=r.y+.15*sin(r.x*5.+.35*time)+.12*r.z;
          vec3 white=vec3(1.,.965,.89),amber=vec3(1.,.24,.034),ice=vec3(.55,.71,1.);
          float key=panel(y-.48,.11,.09)+.85*panel(x+.66,.045,.08);
          float strip=panel(y-.7,.012,.017)+panel(x-.74,.025,.075)+panel(y+.47,.027,.04);
          float heat=panel(x+.22,.1,.21)+.85*panel(y+.7,.05,.18);
          vec3 metal=vec3(.044,.04,.052)+vec3(.4,.39,.4)*smoothstep(-.15,1.,y);
          metal+=ice*.4*panel(x-.36,.075,.26)+amber*heat;
          metal*=1.-.95*panel(y-.14,.088,.04);
          vec3 copper=mix(vec3(.20,.019,.004),vec3(1.,.31,.028),.48+.42*n.y+.1*sin(3.*L.x+time));
          copper+=amber*(heat+.33*key);
          vec3 c=kind<.5?metal:kind<1.5?copper:metal*.25;
          c+=white*(key*(kind<.5?.95:.50)+strip*.97);
          c+=edge*(white*.42+amber*.42);
          if(kind==3.)c=mix(vec3(1.,.19,.01),vec3(1.,1.,.7),pow(max(dot(n,v),0.),2.));
          c*=.78+.22*smoothstep(-2.,1.6,L.y);
          c=mix(c,c*vec3(.94,.86,.8)+vec3(.08,.048,.025)+.12*max(n.y,0.),day);
          gl_FragColor=vec4(c,1.);
        }`
    });
  }

  function rounded(w,h,d,r){
    const geo=isMobile?new T.BoxGeometry(w,h,d,6,6,3):new T.BoxGeometry(w,h,d,10,10,4);
    const pt=new V(),q=new V(),hi=new V(w/2-r,h/2-r,d/2-r),lo=hi.clone().negate();
    for(let i=0;i<geo.attributes.position.count;i++){
      pt.fromBufferAttribute(geo.attributes.position,i);
      q.copy(pt).clamp(lo,hi);pt.sub(q).normalize();
      geo.attributes.normal.setXYZ(i,pt.x,pt.y,pt.z);
      pt.multiplyScalar(r).add(q);geo.attributes.position.setXYZ(i,pt.x,pt.y,pt.z);
    }
    return geo;
  }

// Rounded metal fins. The same pieces travel between three arrangements.
function sculpture(scene,root,u,camera){

  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`varying vec2 q;uniform float aspect,time,day;uniform vec2 center;uniform float size;
    void main(){
      vec2 p=(q-center)*vec2(aspect,1.)/size;
      vec3 c=vec3(.036,.039,.052);
      vec3 warm=vec3(1.,.30,.075);
      c+=vec3(.20,.195,.223)*exp(-4.*length(p-vec2(.03,.14)));
      c+=warm*.45*exp(-4.6*length(p+vec2(.12,.21)));
      float y=p.y+.325;
      float horizon=exp(-18.*abs(y));
      c+=vec3(.39,.27,.22)*horizon*exp(-2.7*abs(p.x));
      if(y<0.){
        float v=-y;
        vec2 g=vec2(p.x,1.)/max(.005,v);
        float line=pow(abs(cos(2.5*g.x)),55.)+pow(abs(cos(g.y*.75)),44.);
        c*=.54+min(1.,v*12.)*.35;
        c+=.048*line*smoothstep(.016,.12,v);
        c+=warm*exp(-abs(p.x)*5.)*.45*exp(-6.*v);
        c*=1.-.89*exp(-24.*p.x*p.x-1100.*(v-.052)*(v-.052));
      }
      vec3 ivory=vec3(.976,.953,.91);
      ivory-=vec3(.055,.16,.235)*exp(-3.1*length(p-vec2(.045,.055)));
      ivory+=vec3(.09,.07,.045)*horizon;
      if(y<0.){
        ivory-=vec3(.16,.18,.19)*exp(4.*y);
        ivory-=vec3(.35,.4,.41)*exp(-18.*p.x*p.x-720.*(y+.055)*(y+.055));
        ivory-=vec3(.018,.087,.105)*exp(-5.*abs(p.x)+3.*y);
      }
      c=mix(c,ivory,day);
      c+=.022*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
      gl_FragColor=vec4(c,1.);
    }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const chrome=finish(0,u),copper=finish(1,u),carbon=finish(2,u),lamp=finish(3,u);
  const assembly=new T.Group();root.add(assembly);
  const plate=rounded(2.36,2.36,.205,.098);
  const count=44;
  const blades=Array.from({length:count},(_,i)=>{
    const fin=new T.Mesh(plate,i%11<6?copper:i%11===6?carbon:chrome);
    assembly.add(fin);return fin;
  });
  const core=new T.Mesh(new T.SphereGeometry(.73,isMobile?28:56,isMobile?18:36),chrome);assembly.add(core);
  root.userData.mechanism={sky,assembly,core,blades};
  const satellite=new T.SphereGeometry(1,isMobile?10:18,isMobile?8:14);
  const sparks=Array.from({length:isMobile?24:55},(_,i)=>{
    const m=new T.Mesh(satellite,i%5===0?lamp:i%2?chrome:copper);
    m.scale.setScalar(.025+rand()**4*.15);root.add(m);
    return {m,a:rand()*PI*2,r:4.2+rand()*2.4,z:rand()*5-2.5};
  });
  const pos=[new V(),new V(),new V()],rot=[new T.Quaternion(),new T.Quaternion(),new T.Quaternion()];
  const euler=new T.Euler(),twist=new T.Quaternion(),axis=new V(0,0,1);
  let mode=0,start=0,previous=0,display=0,turn=0,tilt=0,px=0,py=0;
  const buttons=Array.from(document.querySelectorAll('[data-mode]'));
  function choose(i){
    mode=i;start=previous;
    buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
    if(stopped)display=i;
    refresh.forEach(fn=>fn());
  }
  buttons.forEach((b,i)=>b.onclick=()=>choose(i));
  addEventListener('pointermove',e=>{
    px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5;
  },{passive:true});
  return (time,aspect)=>{
    const phone=innerWidth<=760;
    const size=phone?Math.min(aspect*1.11,.46):Math.min(.975,aspect*.57);
    const cx=phone?.5:.747,cy=phone?.265:.506;
    u.center.value.set(cx,cy);u.size.value=size;
    camera.setViewOffset(aspect*1000,1000,(.5-cx)*aspect*1000,(cy-.5)*1000,aspect*1000,1000);
    const dt=time-previous;previous=time;
    if(time-start>5.6)choose((mode+1)%3);
    display+=((mode-display+4.5)%3-1.5)*(1-Math.exp(-dt*3.5));
    display=(display+3)%3;
    turn+=(px-turn)*(1-Math.exp(-dt*5));tilt+=(py-tilt)*(1-Math.exp(-dt*5));
    const scroll=0;
    const mix=(display+scroll)%3;
    const a=Math.floor(mix),b=(a+1)%3,f=mix-a;
    root.scale.setScalar(size*(1-.11*scroll));
    root.position.y=.09*sin(time*1.45)*size;
    assembly.rotation.set(.27+.24*sin(time*.61)+tilt*.55,-.44+.38*sin(time*.48)+turn*.74+scroll*1.9,-.28+time*.17+scroll*1.8);
    blades.forEach((fin,i)=>{
      const v=i/count*PI*2,s=i/(count-1)-.5;
      const radius=2.43+.14*sin(3*v-time*1.6);
      pos[0].set(radius*cos(v),radius*sin(v),.48*sin(v*2+time));
      rot[0].setFromEuler(euler.set(PI/2,.14*sin(v*2+time),v,'ZXY')).multiply(twist.setFromAxisAngle(axis,v*1.5+time*.76));
      pos[1].set(.86*cos(v+time),s*6.4,.86*sin(v+time));
      rot[1].setFromEuler(euler.set(PI/2,v*1.55-time,0,'YXZ'));
      const row=Math.floor(i/11),lat=(row-1.5)*.74,lng=i*2*PI/11+time*.54+.34*sin(time*1.6+row);
      const radius2=2.8+.39*sin(time*1.65+row*.68);
      pos[2].set(radius2*sin(lng)*cos(lat),radius2*sin(lat),radius2*cos(lng)*cos(lat));
      rot[2].setFromEuler(euler.set(-lat,lng,.14*sin(time+row),'YXZ'));
      fin.position.lerpVectors(pos[a],pos[b],f).multiplyScalar(1+.31*sin(f*PI));
      fin.quaternion.slerpQuaternions(rot[a],rot[b],f);
      const shape=[1,.88,.74];
      const k=shape[a]*(1-f)+shape[b]*f;
      const globe=(a===2?1-f:b===2?f:0);
      fin.scale.set(k*(1-globe*(1-.88*cos(lat))),k,k);
    });
    core.scale.setScalar(.96+.11*sin(time*2)+.6*sin(f*PI));
    sparks.forEach(({m,a,r,z},i)=>{
      const v=a+time*(.12+.013*(i%8));
      m.position.set(cos(v)*r,.79*sin(v)*r,z+.45*sin(v*3));
      m.visible=m.position.x>-4.7&&m.position.y<4.45;
    });
  };
}
function lungs(scene,root,uniforms){
  const dots=[],tints=[],branches=[],lines=[];
  const rows=isMobile?105:235,cols=isMobile?82:190;
  for(const side of [-1,1]){
    for(let j=0;j<rows;j++){
      const u=j/rows;
      const r=(.22+.92*Math.pow(sin(u*PI/2),.65))*(1-.22*Math.pow(u,8));
      for(let i=0;i<cols;i++){
        const a=i/cols*PI*2+.12*sin(j*.028);
        const depth=rand()<.21?rand():1;
        const x=side*(.81+.65*u+r*depth*cos(a))*(.89+.11*sin(u*PI));
        const y=2.18-4.05*u-.47*u**4*cos(a)+.29*(1-u)**9*sin(a)-.09*sin(u*12.+a);
        const z=sin(a)*depth*r*.94;
        const l=.06+rand()*.21+.12*sin(a)**2+.29*Math.pow(Math.abs(cos(a)),12);
        dots.push(x,y,z);tints.push(.11*l,.66*l,l);
      }
    }
    // Stylized bronchial tree, with successively finer branches.
    function fork(x,y,z,angle,len,level){
      const x2=x+len*cos(angle),y2=y+len*sin(angle),z2=z+(rand()-.5)*len*.58;
      const count=isMobile?10+level*11:25+level*27;
      for(let j=0;j<count;j++){
        const f=rand(),radius=.012+.085*(level/7)**3,b=rand()*2*PI;
        if(level<6 && (x+f*(x2-x)>1.76-.43*(y+f*(y2-y)) || x+f*(x2-x)<.47))continue;
        branches.push(side*(x+f*(x2-x)+radius*sin(angle)*cos(b)),y+f*(y2-y)-radius*cos(angle)*cos(b),z+f*(z2-z)+radius*sin(b));
        lines.push(.28,.72,.98);
      }
      if(level>0)for(const dir of [-1,1])fork(x2,y2,z2,angle+dir*(.36+rand()*.41),len*(level===6?.56:.68),level-1);
    }
    fork(0,.98,0,-.73,1.02,6);fork(.78,.34,0,.9,.55,5);fork(.82,.23,0,-1.22,.79,6);
  }
  const trachea=isMobile?800:2700;
  for(let j=0;j<trachea;j++){
    const a=rand()*2*PI,y=rand()*1.6;
    branches.push(.13*sin(a),.98+y,.13*cos(a));lines.push(.33,.69,.83);
  }
  points(root,dots,tints,isMobile?.048:.029,.57);points(root,branches,lines,isMobile?.046:.034,.6);
  const scanner=new T.Group();root.add(scanner);
  const beam=new T.Mesh(new T.PlaneGeometry(6.15,3.5),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){float d=min(min(v.x,v.y),min(1.-v.x,1.-v.y));float stripe=step(.91,fract(v.y*35.));gl_FragColor=vec4(.09,.85,1.,.085+.44*(1.-smoothstep(.002,.008,d))+.09*stripe);}`
  }));beam.rotation.x=-PI/2;scanner.add(beam);
  const glint=new T.Mesh(new T.BoxGeometry(6.12,.012,.02),new T.MeshBasicMaterial({color:0xbdffff,transparent:true}));
  glint.position.z=1.74;scanner.add(glint);
  const ticks=[];
  for(let j=0;j<128;j++){
    const a=j*PI/64,r=j%8?4.78:4.59;
    ticks.push(cos(a)*r,sin(a)*r,-.6,cos(a)*4.86,sin(a)*4.86,-.6)
  }
  const scale=new T.BufferGeometry();
  scale.setAttribute('position',new T.Float32BufferAttribute(ticks,3));
  const dial=new T.LineSegments(scale,new T.LineBasicMaterial({color:0x97ecff,transparent:true,opacity:.55}));scene.add(dial);
  for(const r of [4.42,4.95]){
    const ring=new T.Mesh(new T.RingGeometry(r,r+.009,160),new T.MeshBasicMaterial({color:0x83dfff,transparent:true,opacity:.33}));
    ring.position.z=-.6;scene.add(ring);
  }
  const mist=[],light=[];
  const mistCount=isMobile?450:1700;
  for(let j=0;j<mistCount;j++){mist.push(rand()*14-7,rand()*11-5.5,rand()*5-2.5);light.push(.13,.52,.72)}
  points(scene,mist,light,.019,.51);
  const cloud=root.children[0];
  const scanU={value:0};
  cloud.material.customProgramCacheKey=()=>'lungs-scan-v1';
  cloud.material.onBeforeCompile=shader=>{
    shader.uniforms.scanY=scanU;
    shader.vertexShader='uniform float scanY;\nvarying float vScan;\n'+shader.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\nfloat dy=position.y-scanY;\nvScan=(dy>0.?.42:1.)+2.8*exp(-130.*dy*dy);'
    );
    shader.fragmentShader='varying float vScan;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=vScan;'
    );
  };
  return (t,aspect)=>{
    const level=uniforms.value;
    scanner.position.y=(level-50)*.044;
    scanU.value=scanner.position.y;
    root.children.slice(0,2).forEach(o=>o.material.opacity=isMobile?.62:.65*Math.min(1,(uniforms.dpr.value*uniforms.height/470)**1.7));
    root.rotation.x+=.22;root.rotation.z=-.06;root.scale.setScalar(1.48+.04*sin(t*1.6));
    dial.rotation.z=t*.07;
  }
}
function prices(scene,root,uniforms){
  const values=[-1.4,-1.12,-1.55,-.81,-.61,-1.08,-.29,.57,.27,.69,1.14,.64,-.14,.11,-.41,.24,1.24,.91,1.62,1.3,2.26,2.01];
  const bars=new T.Group();root.add(bars);
  const cube=new T.BoxGeometry();
  const up=new T.MeshStandardMaterial({color:0xff6e26,emissive:0x9e2503,metalness:.36,roughness:.28});
  const down=new T.MeshStandardMaterial({color:0xffe7b5,emissive:0x623528,metalness:.4});
  const warm=new T.DirectionalLight(0xffead5,3.4);warm.position.set(-3,6,4);scene.add(warm,new T.AmbientLight(0xffdac4,1.1));
  const line=new T.LineBasicMaterial({color:0xffb266,transparent:true,opacity:.75});
  const curve=[];
  values.slice(1).forEach((v,i)=>{
    const h=v-values[i],x=(i-10)*.63,y=(v+values[i])*.5;
    const bar=new T.Mesh(cube,h>0?up:down);
    bar.scale.set(.38,Math.abs(h)*1.65,.42);bar.position.set(x,y*1.65,0);
    const wick=new T.Mesh(cube,up);wick.position.copy(bar.position);wick.scale.set(.04,bar.scale.y+.43+rand()*.96,.04);
    bars.add(bar,wick);
    curve.push(new T.Vector3(x,y*1.45-.74,.65));
  });
  const path=new T.CatmullRomCurve3(curve).getPoints(240);
  const ribbon=new T.Line(new T.BufferGeometry().setFromPoints(path),line);root.add(ribbon);
  const tracks=[];
  const trackCount=isMobile?16:32;
  for(let k=1;k<=trackCount;k++){
    const series=path.map((p,j)=>new T.Vector3(p.x,p.y-.039*k+.24*sin(.057*j+k*.19),p.z-.17*k));
    const l=new T.Line(new T.BufferGeometry().setFromPoints(series),new T.LineBasicMaterial({color:0xff6822,transparent:true,opacity:.44-k*(isMobile?.022:.011)}));
    tracks.push(l);root.add(l);
  }
  const grid=new T.GridHelper(16,24,0xdd6031,0xad5c31);
  grid.scale.z=.62;grid.position.set(0,-3.65,-1.7);grid.material.transparent=true;grid.material.opacity=.48;root.add(grid);
  const marker=new T.Mesh(new T.SphereGeometry(.15,30,20),new T.MeshBasicMaterial({color:0xffedbe}));root.add(marker);
  const dust=[],col=[];
  const dustCount=isMobile?900:3200;
  for(let i=0;i<dustCount;i++){dust.push(20*rand()-10,12*rand()-6,rand()*5-2);col.push(rand(),rand()*.32,.09)}
  points(root,dust,col,.026,.76);
  return (t,aspect)=>{
    const end=uniforms.value,idx=(end-1)*12;
    bars.children.forEach((m,i)=>{m.visible=i<end*2});
    marker.position.copy(path[idx]);marker.scale.setScalar(1+.19*sin(t*5));
    ribbon.geometry.setDrawRange(0,idx+1);tracks.forEach(l=>l.geometry.setDrawRange(0,idx+1));
    root.rotation.x+=.18;root.rotation.z=.035;root.rotation.y+=.86;
    root.position.y=-.22;
    root.scale.setScalar(Math.min(.91,aspect*.69));
  }
}
function transport(canvas,i,schedule){
  const fig=canvas.closest('figure'),play=fig.querySelector('.play'),slider=fig.querySelector('input'),out=fig.querySelector('output');
  let playing=!motion.matches,clock=i===1?0:7.6;
  const title=i===1?'scan':'timeline';
  function set(value){
    playing=value;play.textContent=value?'Ⅱ':'▶';
    play.setAttribute('aria-label',(value?'Pause ':'Play ')+title);
    schedule();
  }
  function update(){
    const n=Number(slider.value);
    out.value=i===1?n+'%':n+'/21';
    slider.style.setProperty('--at',((n-slider.min)/(slider.max-slider.min)*100)+'%');
  }
  play.onclick=()=>set(!playing);
  slider.oninput=()=>{
    set(false);update();
    const n=Number(slider.value);
    clock=i===1?Math.asin(n/50-1)/1.2:(n-1)/3;
  };
  motion.addEventListener('change',e=>set(!e.matches));
  set(playing);update();
  return {
    get playing(){return playing},
    advance(dt){
      if(playing){
        clock+=dt;
        slider.value=i===1?50+50*sin(clock*1.2):Math.min(21,1+Math.floor((clock%9)*3));
        update();
      }
      return Number(slider.value)
    }
  };
}
const views=[];
function setup(canvas,build,i){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:!isMobile&&i!==1});
  const scene=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera(44,1,.1,80);
  camera.position.z=13;scene.add(root);
  const uniforms={day:{value:document.documentElement.dataset.theme==='light'?1:0},center:{value:new T.Vector2()},size:{value:1},time:{value:0},aspect:{value:1},dpr:{value:1}};
  const animate=build(scene,root,uniforms,camera);
  let visible=false,frame=0,previous=0,t=0,grab,rx=0,ry=0;
  const control=i?transport(canvas,i,schedule):null;
  function schedule(){if(visible&&!frame&&!document.hidden)frame=requestAnimationFrame(render)}
  function render(now){
    frame=0;
    const dt=Math.min(.06,(now-previous)/1000);previous=now;
    const moving=i?control.playing:!stopped;
    if(canvas.style.opacity==='0'){
      if(moving)schedule();
      return;
    }
    if(moving)t+=dt;
    if(i)uniforms.value=control.advance(dt);
    uniforms.time.value=t;
    root.rotation.x=rx+(i===2?.12:0);
    root.rotation.y=ry+(i===2?-.38:i===1?.24:0)+.18*sin(t*.48);
    animate(t,camera.aspect);renderer.render(scene,camera);
    if(moving)schedule();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    uniforms.height=h;camera.aspect=w/h;camera.updateProjectionMatrix();
    const maxDpr=isMobile?1.25:2,budget=isMobile?750000:2400000;
    uniforms.dpr.value=Math.min(maxDpr,devicePixelRatio,Math.sqrt(budget/(w*h)));
    renderer.setPixelRatio(uniforms.dpr.value);renderer.setSize(w,h,false);schedule();
  }
  canvas.onpointerdown=e=>{
    grab=[e.clientX,e.clientY,rx,ry,e.pointerType==='touch'];
    if(e.pointerType!=='touch')canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!grab)return;
    const dx=e.clientX-grab[0],dy=e.clientY-grab[1];
    if(grab[4]){
      if(Math.abs(dy)>Math.abs(dx)+6){grab=null;return}
      if(Math.abs(dx)<6)return;
    }
    rx=grab[2]+dy*.007;
    ry=grab[3]+dx*.008;schedule();
  };
  canvas.onpointerup=()=>{grab=null};
  canvas.onpointercancel=()=>{grab=null};
  canvas.onlostpointercapture=()=>{grab=null};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();ry+=e.key==='ArrowRight'?.22:-.22;schedule();
  };
  canvas.ondblclick=()=>{rx=ry=0;schedule()};
  if(i){
    const reset=canvas.parentElement.querySelector('button');
    reset.onclick=canvas.ondblclick;
  }
  canvas.parentElement.style.backgroundImage='none';
  canvas.addEventListener('webglcontextlost',()=>fallback(canvas));
  new ResizeObserver(resize).observe(canvas.parentElement);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  views[i]={canvas,scene,root,camera,uniforms};
  window.addEventListener('portfolio-theme',()=>{
    uniforms.day.value=document.documentElement.dataset.theme==='light'?1:0;
    if (!i && visible) renderer.render(scene,camera);
    schedule();
  });
  refresh.push(schedule);resize();
}
function fallback(canvas){
  canvas.hidden=true;const reset=canvas.parentElement.querySelector('button');if(reset)reset.hidden=true;canvas.parentElement.style.backgroundImage='';
  if(canvas.closest('figure'))canvas.closest('figure').querySelector('figcaption').hidden=true;
  if(canvas.closest('.field'))document.querySelector('.motion').hidden=true;
}
document.querySelectorAll('canvas').forEach((canvas,i)=>{
  try{if(!T||!canvas.getContext('webgl2',{alpha:true,antialias:!isMobile&&i!==1}))return fallback(canvas);setup(canvas,[sculpture,lungs,prices][i],i)}catch(error){fallback(canvas)}
});
if(views.filter(Boolean).length===3){
  try{installJourney()}catch(error){document.documentElement.classList.add('no-journey');console.warn('Static navigation enabled',error)}
}else document.documentElement.classList.add('no-journey');
// Project the real scenes into a common full-window camera while travelling.
// At either end its off-axis projection lines up with the embedded canvas.
function installJourney(){
  const first=document.querySelector('.hero');
  const stops=[first,...document.querySelectorAll('.study'),document.querySelector('#skills')];
  const deck=document.querySelector('.deck');
  const flight=document.createElement('div');
  flight.id='crossing';flight.hidden=true;flight.setAttribute('aria-hidden','true');
  flight.innerHTML='<div class="mist"></div><canvas></canvas><small class="route"><b></b><i></i><b></b></small>';
  document.body.append(flight);
  const mist=flight.firstChild,trail=flight.lastChild;
  const renderer=new T.WebGLRenderer({canvas:flight.querySelector('canvas'),antialias:!isMobile,alpha:true});
  renderer.autoClear=false;
  let lost=false;
  renderer.domElement.addEventListener('webglcontextlost',()=>{lost=true;restore()});
  const cam=new T.PerspectiveCamera(44,1,.05,110);
  const transit=new T.Scene();
  const labels=['Intro','Lung detection','Stock prediction','Skills'];
  const ease=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
  const lerp=T.MathUtils.lerp;
  const {sky,assembly,core,blades}=views[0].root.userData.mechanism;
  const clean=new T.Quaternion(),axis=new V(0,0,1),temp=new T.Quaternion();
  const oldRot=new T.Euler();
  const saved=blades.map(()=>({p:new V(),q:new T.Quaternion(),s:new V()}));
  const bridge=new T.Group();transit.add(bridge);
  const hoops=Array.from({length:isMobile?10:16},(_,i)=>{
    const hoop=new T.Group();bridge.add(hoop);
    const mat=new T.MeshBasicMaterial({color:i%2?0xff7c37:0x77e9ff,transparent:true,opacity:.66});
    for(let j=0;j<3;j++){
      const arc=new T.Mesh(new T.TorusGeometry(3.5,i%3===0?.028:.008,5,isMobile?56:84,1.94),mat);
      arc.rotation.z=j*PI*2/3;hoop.add(arc);
    }
    return hoop;
  });
  const dust=new T.Group();bridge.add(dust);
  const d=[],tint=[];
  const tunnelDust=isMobile?2400:8200;
  for(let i=0;i<tunnelDust;i++){
    const a=rand()*6.28,r=2.4+rand()*3.2;
    d.push(cos(a)*r,sin(a)*r,rand()*42-23);tint.push(.4+rand()*.6,.47+rand()*.53,.54+rand()*.46);
  }
  points(dust,d,tint,isMobile?.045:.031,.68);
  // The second transition uses the lung vertices as the source of the stream.
  const cloud=views[1].root.children[0].geometry.attributes.position;
  const flow=new T.Group();transit.add(flow);
  const count=isMobile?2500:8000,coords=new Float32Array(count*3),tones=new Float32Array(count*3);
  const seeds=Float32Array.from({length:count*3},rand);
  points(flow,coords,tones,isMobile?.072:.052,.85);
  const stream=flow.children[0],attr=stream.geometry.attributes;
  stream.frustumCulled=false;
  const bars=views[2].root.children[0].children;
  const caps=new T.Group();transit.add(caps);
  const block=rounded(1.95,1.54,.52,.23);
  const white=new T.MeshStandardMaterial({color:0xede6d8,metalness:.23,roughness:.26});
  const dark=new T.MeshStandardMaterial({color:0x413b35,metalness:.43,roughness:.38});
  const orange=new T.MeshStandardMaterial({color:0xff590c,metalness:.26,roughness:.23});
  const keys=Array.from({length:6},(_,i)=>{
    const key=new T.Group();caps.add(key);
    const label=document.createElement('canvas');label.width=384;label.height=256;
    const ctx=label.getContext('2d');
    key.userData.update=()=>{
    const source=document.querySelectorAll('.keys button')[i];
    if(!source)return;
    ctx.clearRect(0,0,384,256);
    ctx.textAlign='center';ctx.fillStyle='#221e1b';
    ctx.font='bold 78px monospace';
    const symbol=source.querySelector('path');
    if(symbol){
      ctx.save();ctx.translate(151,32);ctx.scale(3.4,3.4);ctx.lineWidth=1.8;
      ctx.strokeStyle='#24201b';ctx.stroke(new Path2D(symbol.getAttribute('d')));ctx.restore();
    }
    ctx.font='bold 44px sans-serif';
    ctx.fillText(source.textContent,192,202,355);
    top.material=source.getAttribute('aria-pressed')==='true'?orange:white;
    decal.material.map.needsUpdate=true;
    };
    const decal=new T.Mesh(new T.PlaneGeometry(1.75,1.18),new T.MeshBasicMaterial({map:new T.CanvasTexture(label),transparent:true}));
    decal.position.z=.263;key.add(decal);
    const top=new T.Mesh(block,i===0?orange:white);
    const foot=new T.Mesh(block,dark);foot.position.z=-.2;foot.scale.set(1.04,1.05,.88);
    key.add(top,foot);
    return key;
  });
  const light=new T.DirectionalLight(0xffeddf,3.7);light.position.set(-3,6,4);
  transit.add(light,new T.HemisphereLight(0xfff5db,0xa27667,1.35));
  let W=0,H=0,bar=0,track=[],frame=0,active=-1;
  const controls=stops.map(s=>s.querySelectorAll('.intro,.shelf,.motion,.copy,figcaption,.restore,.instrument small,.readout>*,.console'));
  function measure(){
    bar=header.offsetHeight;
    if(W!==innerWidth || H!==innerHeight){
    W=innerWidth;H=innerHeight;
    const maxDpr=isMobile?1:1.75,budget=isMobile?420000:2200000;
    renderer.setPixelRatio(Math.min(maxDpr,devicePixelRatio,Math.sqrt(budget/(W*H))));
    renderer.setSize(W,H,false);
    }
    track=stops.map((s,i)=>i?s.getBoundingClientRect().top+scrollY-bar:0);
    request();
  }
  setTimeout(()=>{try{renderer.compile(transit,cam)}catch{}},400);
  function request(){if(!frame)frame=requestAnimationFrame(draw)}
  function restore(){
    if(active<0)return;
    views.forEach(v=>v.canvas.style.opacity='');
    for(const nodes of controls)for(const node of nodes){
      node.style.opacity='';node.style.translate='';node.style.rotate='';
    }
    flight.hidden=true;active=-1;
    refresh.forEach(fn=>fn());
  }
  function projection(x,y,h,z=13,roll=0){
    cam.position.set(0,0,z);cam.rotation.set(0,0,roll);
    cam.fov=2*Math.atan(Math.tan(22*PI/180)*H/h)*180/PI;
    cam.setViewOffset(W,H,W/2-x,H/2-y,W,H);
    cam.updateProjectionMatrix();
  }
  function renderObject(i,m,incoming){
    const {scene,root,canvas,camera}=views[i];
    const rect=canvas.getBoundingClientRect();
    const ox=i?rect.left+rect.width/2:rect.width/2-(camera.view?.offsetX||0)*rect.width/(camera.view?.fullWidth||1);
    const oy=i?rect.top+rect.height/2:rect.top+rect.height/2-(camera.view?.offsetY||0)*rect.height/(camera.view?.fullHeight||1);
    const toward=ease(0,.72,m);
    const x=lerp(ox,W*(.5+(incoming?.08:-.08)*sin(m*PI)),toward)-(i===2&&!incoming?W*.97*ease(.38,.98,m):0);
    const y=lerp(oy,H*.49,toward);
    const height=lerp(rect.height,Math.min(H,W*.91),toward);
    const z=incoming?13+29*m*m+90*ease(.8,1,m):i===0?13-17*m*m:13-6*m*m;
    const fade=i===1?(incoming?1-ease(.34,.94,m):1-ease(.36,.75,m)):1;
    const materials=new Map();
    if(fade<1)scene.traverse(o=>{
      if(o.material&&!materials.has(o.material)){
        materials.set(o.material,o.material.opacity);
        o.material.opacity*=o===root.children[2]?fade*fade:fade;
      }
    });
    const savedY=root.rotation.y,savedX=root.rotation.x;
    root.rotation.y=savedY+(incoming?-1:1)*m*(i===0?0:1.35);
    root.rotation.x=savedX+(incoming?.36:-.24)*m;
    projection(x,y,height,z,(incoming?-1:1)*m*.71);
    if(i===0){
      const open=ease(0,.62,m);
      const scale=core.scale.x;
      sky.visible=false;core.scale.multiplyScalar(1-open);
      oldRot.copy(assembly.rotation);
      assembly.quaternion.slerp(clean,open);
      root.rotation.y*=1-open;root.rotation.x*=1-open;
      blades.forEach((fin,k)=>{
        const s=saved[k],a=2*PI*k/blades.length+m*1.6;
        s.p.copy(fin.position);s.q.copy(fin.quaternion);s.s.copy(fin.scale);
        const r=3.7+.37*cos(a*4+m*5);
        fin.position.set(lerp(s.p.x,cos(a)*r,open),lerp(s.p.y,sin(a)*r,open),lerp(s.p.z,1.7*sin(a*3+m*3),open));
        temp.setFromAxisAngle(axis,a+.45);
        fin.quaternion.slerp(temp,open);
        fin.scale.y=lerp(fin.scale.y,.27,open);
      });
      renderer.render(scene,cam);
      blades.forEach((fin,k)=>{const s=saved[k];fin.position.copy(s.p);fin.quaternion.copy(s.q);fin.scale.copy(s.s)});
      assembly.rotation.copy(oldRot);core.scale.setScalar(scale);sky.visible=true;
    }else renderer.render(scene,cam);
    materials.forEach((v,k)=>k.opacity=v);
    root.rotation.x=savedX;root.rotation.y=savedY;
  }
  function transfer(p){
    const a=ease(.17,.84,p);
    for(let i=0;i<count;i++){
      const j=i*3,k=i*11%cloud.count;
      const n=seeds[j],q=seeds[j+1],r=seeds[j+2];
      const f=ease(.03*q,.81+.19*q,a);
      const pulse=sin(f*PI),u=f*PI*2+n*6.283;
      const target=bars[Math.floor(n*21)*2];
      const x=lerp(cloud.getX(k)*1.6,target.position.x+(q-.5)*.38,f);
      const y=lerp(cloud.getY(k)*1.6,target.position.y+(r-.5)*target.scale.y,f);
      const z=lerp(cloud.getZ(k)*1.6,(q-.5)*.42,f);
      attr.position.setXYZ(i,x+cos(u)*pulse*(1+4*r),y+sin(u*2+x*.32)*pulse*(1.4+q),z+pulse*(q*12-4));
      attr.color.setXYZ(i,.16+f*.84,.86-.48*f,1-.93*f);
    }
    attr.position.needsUpdate=attr.color.needsUpdate=true;
    flow.scale.setScalar(Math.min(1,W/H*.78));flow.position.x=(1-2*a)*1.3*flow.scale.x;
    flow.rotation.y=-.6*sin(a*PI);
    stream.material.opacity=.77*ease(.15,.37,p)*(1-ease(.68,.86,p));
    stream.material.size=(isMobile?.068:.045)*Math.min(1,W/H);
  }
  // Ease the transition camera between touch samples while leaving page scroll native.
  let cameraY=scrollY,lastFrame=0;
  function draw(now){
    frame=0;
    const delta=scrollY-cameraY;
    const elapsed=Math.min(48,Math.max(1,now-lastFrame));
    lastFrame=now;
    if(isMobile && !motion.matches && !ride && Math.abs(delta)>1 && Math.abs(delta)<H*.65){
      cameraY+=delta*(1-Math.exp(-elapsed/42));
      request();
    }else cameraY=scrollY;
    const y=cameraY;
    const index=track.findIndex((v,i)=>i<3&&y>=v&&y<track[i+1]);
    if(lost||motion.matches||index<0||document.hidden||views.some(v=>v.canvas.hidden)){restore();return}
    const end=track[index+1],distance=end-track[index];
    const range=Math.min(distance*.88,H*(isMobile && index>0 ? .68 : .87));
    const p=Math.min(1,Math.max(0,(y-(end-range-24))/range));
    if(p<=0||p>=1){restore();return}
    if(active!==index){
      restore();active=index;flight.hidden=false;
      if(index===2)keys.forEach(k=>k.userData.update());
      trail.firstChild.textContent=labels[index];trail.lastChild.textContent=labels[index+1];
    }
    const veil=ease(0,.3,p)*(1-ease(.67,1,p));
    const tone=ease(.32,.72,p);
    const bg=['226,92,34','32,190,229','233,89,26','255,170,90'];
    mist.style.background='radial-gradient(ellipse at 50% 49%,rgba('+bg[index]+','+(.3*(1-tone))+'),transparent 66%),radial-gradient(ellipse at 50% 49%,rgba('+bg[index+1]+','+(.28*tone)+'),transparent 66%),#080a10';
    mist.style.opacity=veil;
    trail.style.opacity=ease(.2,.4,p)*(1-ease(.62,.8,p));
    trail.style.setProperty('--pct',p*100+'%');
    for(const j of [index,index+1]){
      const sign=j===index?1:-1;
      const amount=ease(0,.35,j===index?p:1-p);
      controls[j].forEach(node=>{
        if(node.classList.contains('console')){
          node.style.opacity=ease(.63,.9,p);
          return;
        }
        node.style.opacity=1-amount;
        node.style.translate=(sign*amount*-110)+'px 0';
        node.style.rotate='y '+(sign*amount*55)+'deg';
      });
      if(views[j])views[j].canvas.style.opacity='0';
    }
    renderer.clear();
    bridge.visible=index===0;flow.visible=index===1;caps.visible=index===2;
    if(index===0){
      bridge.position.z=lerp(-17,30,p);
      bridge.rotation.z=p*2.5;
      bridge.scale.set(Math.min(1,W/H*1.5),Math.min(1,W/H*1.5),1);
      hoops.forEach((g,i)=>{
        g.position.z=13-i*2;
        g.rotation.z=i*.28-p*3;
        g.children[0].material.opacity=veil*.75;
      });
      dust.children[0].material.opacity=veil*.73;
    }
    if(index===1)transfer(p);
    if(index===2){
      const f=ease(.19,.89,p);
      const rect=deck.getBoundingClientRect();
      const unit=10.5/H;
      keys.forEach((key,k)=>{
        const u=k/5,theta=u*PI*2+1.6*p;
        const spread=sin(PI*f);
        const x=(rect.left+rect.width*(.2+.3*(k%3))-W/2)*unit;
        const mobile=Math.min(1,W/H*.77);
        const y=(H/2-rect.top-rect.height*(.46+.32*Math.floor(k/3)))*unit;
        
        const landing=ease(.6,.97,f);
        key.position.set(lerp(mobile*((u-.5)*8+cos(theta)*2.2*spread),x,landing),lerp((u-.5)*4+2.23*sin(theta)*spread,Math.max(-3.5,y),landing),spread*2.8);
        key.rotation.set((1-f)*PI*1.72+.19,(1-f)*(3.5+u*3),-.11+(1-f)*theta);
        key.scale.setScalar(lerp((.73+.33*spread)*Math.min(1,W/H*.99),rect.width*.138*unit,landing)*ease(.19,.4,p)*(1-ease(.79,.92,p)));
      });
    }
    const outgoing=ease(0,.64,p),incoming=ease(0,.64,1-p);
    
    if(p<.59){
      renderObject(index,outgoing,false);
    }
    renderer.clearDepth();
    if(p>.41&&index<2)renderObject(index+1,incoming,true);
    renderer.clearDepth();
    projection(W/2,H/2,H);
    renderer.render(transit,cam);
  }
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('resize',measure);
  window.addEventListener('portfolio-theme',request);
  motion.addEventListener('change',request);
  document.addEventListener('visibilitychange',request);
  new ResizeObserver(measure).observe(document.querySelector('main'));
  measure();
  // Leave wheel and touch scrolling native without auto-snapping back.
  let ride=0;
  function cancel(){cancelAnimationFrame(ride);ride=0}
  function travel(dest,ms,done){
    cancel();
    const from=scrollY,delta=dest-from;
    if(Math.abs(delta)<1){done?.();return}
    const start=performance.now();
    function step(now){
      const f=T.MathUtils.clamp((now-start)/ms,0,1);
      scrollTo(0,from+delta*(.5-.5*cos(f*PI)));
      if(f<1)ride=requestAnimationFrame(step);
      else {ride=0;done?.()}
    }
    ride=requestAnimationFrame(step);
  }
  window.addEventListener('wheel',cancel,{passive:true});
  window.addEventListener('popstate',cancel);
  window.addEventListener('pointerdown',cancel,{passive:true});
  window.addEventListener('keydown',cancel);
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(!link||motion.matches||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    const target=document.getElementById(link.hash.slice(1));
    if(!target)return;
    e.preventDefault();
    const dest=Math.max(0,Math.min(document.body.scrollHeight-H,target.getBoundingClientRect().top+scrollY-bar));
    const duration=Math.min(isMobile ? 2200 : 3000,420+Math.abs(dest-scrollY)/H*800);
    history.pushState(null,'',link.hash);
    travel(dest,duration,()=>{
      target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
    });
  });
}

})(window.THREE)

// Each key exposes a résumé skill without assigning a fabricated score.
const banks=[
 [
 ['Python','I used Python for image classification and time-series forecasting.','M9 8 4 12l5 4m6-8 5 4-5 4M14 4l-4 16'],
 ['SQL','I use SQL to work with structured data in MySQL.','M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0'],
 ['Analysis','I used Pandas and NumPy to clean historical stock data and prepare features for forecasting.','M3 20h18M6 16v-5m6 5V4m6 12V8'],
 ['Vision','I processed images with OpenCV and used scikit-learn to train classifiers.','M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
 ['Models','My projects covered linear regression, Random Forest, support vector machines and LSTM models.','M12 3 3 19h18ZM7.5 11h9L12 19Z'],
 ['Java','My Java full-stack training at EduBridge covered application development with MySQL.','M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zm13 1h2a3 3 0 0 1 0 6h-2M8 6V3m5 3V3']
 ],
 [
 ['Excel','I have intermediate Excel skills and I’m learning advanced reporting techniques.','M3 4h18v16H3zM3 9h18M9 9v11M3 14h18'],
 ['Reporting','I use dashboards and visualizations to summarize trends. I’m currently learning Power BI.','M3 4h18v16H3zM3 10h18M13 10v10'],
 ['Research','I’m interested in market research and comparing trends across different groups.','M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6'],
 ['Business','I focus on checking figures and explaining changes in performance in plain language.','M3 7h18v13H3zm5 0V4h8v3M3 12h18m-9-1v3'],
 ['Digital','My digital analytics skills include Google Analytics, YouTube Analytics and Google Ads.','M2 12h20M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m9-9q-8 9 0 18 8-9 0-18'],
 ['Automation','I’m familiar with VBA, JavaScript and Google Apps Script for automating reporting tasks.','M13 2 4 14h7l-1 8 10-13h-8Z']
 ]
];
const keys=document.querySelector('.keys'),modes=document.querySelectorAll('[data-set]'),screen=document.querySelector('#selection');
const meter=document.querySelector('.meter');
for(let j=0;j<10;j++)meter.append(document.createElement('i'));
function selectKey(set,i){
  const [name,copy]=banks[set][i];
  [...keys.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  screen.querySelector('h3').textContent=name;
  screen.querySelector('p').textContent=copy;
  document.querySelector('#signal').textContent=(set?'NON-IT':'IT')+' / 0'+(i+1);
  [...meter.children].forEach((bar,j)=>{
    bar.style.transform='scaleY('+(.25+.75*Math.abs(Math.sin((j+1)*(.64+i)+set)))+')';
  });
  if(!motion.matches)screen.animate([{opacity:.25,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:240});
}
function changeBank(set){
  modes.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===set)));
  document.querySelector('#domain').innerHTML=(set?'Reporting &amp; <br>research':'Data &amp; <br>development')+'<span>.</span>';
  keys.replaceChildren();
  banks[set].forEach(([label,copy,path],i)=>{
    const b=document.createElement('button');
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+label;
    b.setAttribute('aria-controls','selection');
    b.onclick=()=>selectKey(set,i);
    keys.append(b);
    if(!motion.matches)b.animate([{transform:'translateY(0) rotateX(75deg)'},{transform:'translateY(-1cqw) rotateX(0)'}],{duration:230,delay:i*42});
  });
  selectKey(set,0);
}
modes.forEach((b,n)=>b.onclick=()=>changeBank(n));
changeBank(0);
