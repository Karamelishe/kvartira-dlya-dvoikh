(() => {
  const $=s=>document.querySelector(s), panel=document.querySelectorAll('aside section');
  document.querySelectorAll('[data-tab]').forEach(button=>button.onclick=()=>{
    panel.forEach(el=>el.hidden=el.id!==button.dataset.tab);
    document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    if(button.dataset.tab==='finish')for(const swatch of document.querySelectorAll('[data-preview]')){
      swatch.style.backgroundImage='url('+model.finishPreview(swatch.dataset.preview)+')';swatch.style.backgroundSize='cover';delete swatch.dataset.preview
    }
  });
  const stage=$('#viewport');
  let renderer;
  try {renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}
  catch(e){$('#fallback').hidden=false;document.querySelector('[data-tab="plans"]').click();return}
  stage.append(renderer.domElement);
  const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,1.8,5500);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const hemi=new T.HemisphereLight(0xfffaf0,0x959b88,1);scene.add(hemi);
  const sun=new T.DirectionalLight(0xfff2d5,.88);sun.position.set(-530,830,110);sun.target.position.set(260,0,350);scene.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-590,right:590,top:600,bottom:-600,near:1,far:1900});
  sun.shadow.normalBias=.65;sun.shadow.bias=-.00015;
  const model=buildApartment(scene);
  const base=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshStandardMaterial({color:0xe6e1d6}));
  base.rotation.x=-Math.PI/2;base.position.y=-13;base.receiveShadow=true;scene.add(base);
  const roof=new T.Mesh(new T.PlaneGeometry(551,697),new T.MeshStandardMaterial({color:0xfff9ec,side:T.DoubleSide}));
  roof.rotation.x=Math.PI/2;roof.position.set(275,270,348);roof.castShadow=true;scene.add(roof);
  const views={
    overview:{name:'Обзор квартиры'},plan:{name:'Вид сверху'},
    hall:{name:'Прихожая',pos:[508,164,558],at:[356,106,660]},
    living:{name:'Кухня-гостиная',pos:[344,161,290],at:[118,115,98]},
    desks:{name:'Рабочие места',pos:[168,158,192],at:[143,96,23]},
    kitchen:{name:'Кухня и стойка',pos:[223,157,181],at:[424,113,60]},
    appliances:{name:'Кухонный гарнитур',pos:[397,157,225],at:[422,121,22]},
    sink:{name:'Мойка и угловой шкаф',pos:[369,154,181],at:[522,173,104]},
    bedroom:{name:'Спальня',pos:[249,156,594],at:[130,81,390]},
    ceiling:{name:'Спальня · вечерний контур',pos:[246,146,585],at:[108,244,379]},
    tv:{name:'Вид с кровати',pos:[137,104,384],at:[137,148,689]},
    bath:{name:'Ванная',pos:[421,155,368],at:[473,79,503]},
    balcony:{name:'Балкон',pos:[-63,157,177],at:[100,117,275]}
  };
  let mode='overview',active='overview',night=false,dirty=true,az=.53,elev=1.02,zoom=1,yaw=0,pitch=0,walkHeight=162;
  let dragging=null,multi=false,pinchDist=0,pinchZoom=1;const pointers=new Map(),keys=new Set(),ray=new T.Raycaster();
  let noticeTimer;function message(s){$('#notice').textContent=s;$('#notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').hidden=true,3200)}
  function refreshLights(){
    const overhead=mode!=='walk';
    hemi.intensity=night?(overhead?.42:.20):(overhead?.86:.72);
    sun.intensity=night?.09:(overhead?.82:.55);sun.color.set(night?0xaac2e2:0xffefd6);
    scene.background=new T.Color(night?0x303b43:0xe6e1d6);
    base.material.color.set(night?0x39464d:0xe6e1d6);
    for(const [id,g] of Object.entries(model.groups)){
      g.l.intensity=g.on?g.power*(night?1.65:1):0;g.emitter.emissiveIntensity=g.on?1.1:0;g.emitter.color.set(g.on?0xffe6bc:0xb6b5aa);
      if(g.wallGlow){
        g.emitter.color.setHex(g.on?0xffe6bc:0xfff9ec);
        g.emitter.emissiveIntensity=g.on?1.8:0;
        for(const glow of g.wallGlow)glow.visible=g.on&&!overhead;
      }
      const b=document.getElementById('light-'+id);if(b)b.setAttribute('aria-pressed',String(g.on))
    }
    $('#day').textContent=night?'☾   Ночь':'☼   День';$('#day').setAttribute('aria-pressed',String(night));dirty=true
  }
  function toggleLight(id){const g=model.groups[id];g.on=!g.on;refreshLights();message(g.name+(g.on?' · включено':' · выключено'))}
  for(const [id,g] of Object.entries(model.groups)){let b=document.createElement('button');b.className='light';b.id='light-'+id;b.textContent=g.name;b.onclick=()=>toggleLight(id);$('#lightList').append(b)}
  function setNight(){night=!night;refreshLights()}$('#day').onclick=setNight;
  const palettes={
    wall:{name:'Стены',options:[['Тёплый белый','#f5eee0'],['Шалфей','#c2cebb'],['Песочный','#dbcab3'],['Дымчато-синий','#b5c5ce'],['Льняные обои','#cfc9c5',true]]},
    floor:{name:'Деревянный пол',options:[['Светлый дуб','#f5dfc2'],['Натуральный дуб','#ddb383'],['Орех','#aa815f'],['Дуб с сучками','#bbaa91',true]]},
    front:{name:'Мебельные фасады',options:[['Серо-бежевый','#b7b2a1'],['Молочный','#e5dfcf'],['Оливковый','#8c9a7f'],['Графит','#646b68']]}
  };
  let saved={};try{saved=JSON.parse(localStorage.getItem('apartment-b-finishes'))||{}}catch{}
  function applyFinish(id,index){
    const p=palettes[id];if(!Number.isInteger(index)||!p.options[index])index=0;
    saved[id]=index;const [name,color,textured]=p.options[index];
    model.setFinish(id,color,textured);
    document.querySelectorAll('[data-finish="'+id+'"]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    document.getElementById('chosen-'+id).textContent=name;
    try{localStorage.setItem('apartment-b-finishes',JSON.stringify(saved))}catch{}dirty=true
  }
  for(const [id,p] of Object.entries(palettes)){
    const field=document.createElement('fieldset'),legend=document.createElement('legend'),current=document.createElement('span'),row=document.createElement('div');current.id='chosen-'+id;
    legend.append(p.name+' · ',current);field.append(legend,row);row.className='swatches';$('#palettes').append(field);
    p.options.forEach(([name,color,textured],index)=>{const b=document.createElement('button');b.dataset.finish=id;if(textured)b.dataset.preview=id;b.title=name;b.setAttribute('aria-label',p.name+' — '+name);b.style.setProperty('--sw',color);b.onclick=()=>applyFinish(id,index);row.append(b)});applyFinish(id,saved[id])
  }
  $('#resetFinishes').onclick=()=>Object.keys(palettes).forEach(id=>applyFinish(id,0));
  $('#photoFinishes').onclick=()=>{for(const id of ['wall','floor'])applyFinish(id,palettes[id].options.findIndex(option=>option[2]))};
  const target=new T.Vector3(212,25,349);
  function cameraUpdate(){
    if(mode==='walk'){camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0,'YXZ')}
    else{
      const a=mode==='plan'?0:az,b=mode==='plan'?Math.PI/2-.0001:elev;
      const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));
      const extent=[[0,0,0],[550,0,0],[0,0,701],[550,0,701],[-124,68,95],[-124,68,391],
        [0,80,0],[550,225,0],[550,220,236],[423,240,695],[283,240,695],[0,108,695],[550,68,701]];
      let fit=0;
      for(const [x,y,z] of extent){
        const dx=x-target.x,dy=y-target.y,dz=z-target.z,radial=dx*Math.sin(a)+dz*Math.cos(a);
        const horizontal=dx*Math.cos(a)-dz*Math.sin(a),vertical=dy*Math.cos(b)-radial*Math.sin(b);
        const towardCamera=dy*Math.sin(b)+radial*Math.cos(b);
        fit=Math.max(fit,towardCamera+Math.abs(horizontal)/(tan*camera.aspect*.91),towardCamera+Math.abs(vertical)/(tan*.82));
      }
      const dist=fit*zoom;
      camera.position.set(target.x+dist*Math.cos(b)*Math.sin(a),target.y+dist*Math.sin(b),target.z+dist*Math.cos(b)*Math.cos(a));camera.lookAt(target)
    }dirty=true
  }
  function setView(id,updateHash=true){
    if(!views[id])id='overview';const v=views[id];active=id;mode=v.pos?'walk':id;
    if(id==='ceiling'){
      night=true;model.groups.contour.on=true;
      for(const other of ['bedroom','bed1','bed2'])model.groups[other].on=false;
    }
    roof.visible=mode==='walk';renderer.localClippingEnabled=mode!=='walk';
    for(const m of model.cutMaterials){m.clippingPlanes=mode==='walk'?null:[model.clipping];m.clipShadows=true}
    for(const [key,g] of Object.entries(model.groups))for(const fixture of g.fixtures)fixture.visible=mode==='walk'||!['living','bedroom','bath','hall','contour'].includes(key);
    $('#activeView').textContent=v.name;$('#pad').hidden=mode!=='walk';$('#walk').textContent=mode==='walk'?'К обзору':'Начать прогулку';
    $('#help').textContent=id==='sink'?'Нажмите на фасад сушилки или углового шкафа':mode==='walk'?'Тяните для осмотра · WASD или кнопки для ходьбы':mode==='plan'?'Колесо или щипок для масштаба':'Тяните для вращения · Колесо для масштаба';
    document.querySelectorAll('[data-view]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.view===id)));
    camera.fov=mode==='walk'?72:43;camera.updateProjectionMatrix();keys.clear();
    if(v.pos){camera.position.fromArray(v.pos);walkHeight=v.pos[1];const dx=v.at[0]-v.pos[0],dy=v.at[1]-v.pos[1],dz=v.at[2]-v.pos[2];yaw=Math.atan2(-dx,-dz);pitch=Math.atan2(dy,Math.hypot(dx,dz))}
    else{zoom=1;az=.53;elev=1.02}
    if(updateHash)try{history.replaceState(null,'','#'+id)}catch{}
    cameraUpdate();refreshLights()
  }
  for(const [id,v] of Object.entries(views)){const b=document.createElement('button');b.dataset.view=id;b.textContent=v.name;b.onclick=()=>setView(id);$('#views').append(b)}
  $('#walk').onclick=()=>setView(mode==='walk'?'overview':'hall');
  function resize(){const {width,height}=stage.getBoundingClientRect();camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();renderer.setSize(width,height,false);cameraUpdate()}
  new ResizeObserver(resize).observe(stage);
  function blocked(x,z){
    const inside=x>=4&&x<=546&&z>=4&&z<=693,balcony=x>=-115&&x<=4&&z>=100&&z<=386;
    if(!inside&&!balcony)return true;
    const r=10;if(model.obstacles.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r))return true;
    return model.doors.some(({p,width,sign})=>{
      const dx=x-p.position.x,dz=z-p.position.z,s=Math.sin(p.rotation.y),c=Math.cos(p.rotation.y);
      const along=(dx*s+dz*c)*sign,across=dx*c-dz*s;return along>=-r&&along<=width+r&&Math.abs(across)<r+2
    })
  }
  function interact(event){
    const rect=stage.getBoundingClientRect();ray.setFromCamera({x:(event.clientX-rect.left)/rect.width*2-1,y:1-(event.clientY-rect.top)/rect.height*2},camera);
    const hits=ray.intersectObjects(scene.children,true);
    for(const hit of hits){
      const o=hit.object;if(!o.visible||o===roof&&mode!=='walk')continue;
      if(mode!=='walk'&&o.material?.clippingPlanes?.length&&hit.point.y>68)continue;
      const a=o.userData.action;
      if(a?.type==='light'){toggleLight(a.id);return}
      if(a?.type==='socket'){message(a.name);return}
      if(a?.type==='door'){
        const d=a.door;d.open=!d.open;d.target=d.open?d.angle:(d.closedAngle??0);
        message((d.label??'Дверь')+(d.open?' открывается':' закрывается'));dirty=true;return
      }
      if(o.material?.transparent&&o.material.opacity<.35)continue;
      if(mode!=='walk'&&Math.abs(hit.point.y)<2&&!blocked(hit.point.x,hit.point.z)){
        setView('hall');camera.position.set(hit.point.x,162,hit.point.z);walkHeight=162;yaw=0;pitch=-.05;$('#activeView').textContent='Прогулка';cameraUpdate()
      }
      break
    }
  }
  function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  stage.onpointerdown=e=>{if(e.button!==0)return;stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){multi=true;pinchDist=distance();pinchZoom=zoom;dragging=null}
    else if(!multi)dragging={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false}
  };
  stage.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2&&mode!=='walk'){zoom=T.MathUtils.clamp(pinchZoom*pinchDist/Math.max(distance(),1),.45,2);cameraUpdate();return}
    if(!dragging)return;const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;
    dragging.moved ||= Math.hypot(e.clientX-dragging.startX,e.clientY-dragging.startY)>4;
    dragging.x=e.clientX;dragging.y=e.clientY;if(!dragging.moved)return;
    if(mode==='walk'){yaw-=dx*.006;pitch=T.MathUtils.clamp(pitch-dy*.005,-1.25,1.25)}
    else if(mode==='overview'){az-=dx*.008;elev=T.MathUtils.clamp(elev+dy*.006,.35,1.53)}
    cameraUpdate()
  };
  function pointerEnd(e){if(!multi&&dragging&&!dragging.moved&&e.type==='pointerup')interact(e);dragging=null;pointers.delete(e.pointerId);if(!pointers.size)multi=false}
  stage.onpointerup=stage.onpointercancel=pointerEnd;
  stage.addEventListener('wheel',e=>{if(mode==='walk')return;e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.45,2);cameraUpdate()},{passive:false});
  const bindings={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
  window.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='KeyN'&&!e.repeat)setNight();
    if(e.code==='Escape')setView('overview');
    if(mode==='walk'&&bindings[e.code]){keys.add(bindings[e.code]);e.preventDefault()}
  });
  window.addEventListener('keyup',e=>keys.delete(bindings[e.code]));window.addEventListener('blur',()=>keys.clear());
  document.querySelectorAll('[data-move]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.move)};b.onlostpointercapture=()=>keys.delete(b.dataset.move)});
  let last=0;
  function tick(now){requestAnimationFrame(tick);const dt=Math.min(.04,(now-last)/1000);last=now;
    for(const door of model.doors){const step=door.target-door.p.rotation.y;if(Math.abs(step)>.001){door.p.rotation.y+=Math.sign(step)*Math.min(Math.abs(step),dt*2.7);dirty=true}}
    if(mode==='walk'&&keys.size){const forward=Number(keys.has('w'))-Number(keys.has('s')),side=Number(keys.has('d'))-Number(keys.has('a'));
      const k=dt*135/Math.max(1,Math.hypot(forward,side)),dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*k,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*k;
      const p=camera.position;if(!blocked(p.x+dx,p.z))p.x+=dx;if(!blocked(p.x,p.z+dz))p.z+=dz;
      if(dx||dz){walkHeight+=(162-walkHeight)*Math.min(1,dt*4);p.y=walkHeight;dirty=true}
    }
    if(dirty){renderer.render(scene,camera);dirty=false}
  }
  window.addEventListener('hashchange',()=>setView(location.hash.slice(1),false));resize();setView(location.hash.slice(1)||'overview',false);requestAnimationFrame(tick)
})();



