/* Model coordinates are centimetres. X goes right on the photographed plan, Z goes down. */
function buildApartment(scene) {
  const T=THREE, groups={}, sockets=[], obstacles=[], doors=[], handles=[], cutMaterials=[];
  const ceiling=270, clipping=new T.Plane(new T.Vector3(0,-1,0),68);
  const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.8,...options});
  const m={wall:mat(0xf5eee0),floor:mat(0xf3ddbd),front:mat(0xb7b2a1),oak:mat(0xbb916a),dark:mat(0x424844),linen:mat(0xe4ddca),sage:mat(0x879a83),white:mat(0xf5f2e7),metal:mat(0xb3b6af,{metalness:.6,roughness:.28}),screen:mat(0x19292e,{roughness:.22}),tile:mat(0xddd8ca),glass:mat(0xc5e2e4,{transparent:true,opacity:.23,depthWrite:false}),soil:mat(0x635444),leaf:mat(0x496a4c),brass:mat(0xb29b6d,{metalness:.5}),seam:mat(0xc9c5b9)};
  function texture(kind){
    const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');let seed=1921;
    const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
    g.fillStyle=kind==='wood'?'#f4e3cb':'#efece4';g.fillRect(0,0,512,512);
    if(kind==='wood'){
      for(let row=0;row<8;row++){let y=row*64;g.fillStyle='rgba(117,77,43,'+(.03+random()*.12)+')';g.fillRect(0,y,512,64);
        g.fillStyle='#beaa90';g.fillRect(0,y,512,1);g.fillRect(Math.floor(random()*512),y,1,64);
        for(let i=0;i<190;i++){const x=random()*512,yy=y+random()*63;g.strokeStyle='rgba(120,79,43,'+(.03+random()*.15)+')';g.beginPath();g.moveTo(x,yy);g.bezierCurveTo(x+18,yy-2,x+39,yy+1,x+random()*100,yy);g.stroke()}
      }
    }else{for(let i=0;i<5000;i++){g.fillStyle=random()>.5?'#e7e4dc':'#f6f3eb';g.fillRect(random()*512,random()*512,2,2)}g.strokeStyle='#bbb8af';g.lineWidth=3;g.strokeRect(0,0,512,512)}
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
  }
  const wood=texture('wood'),tile=texture('tile');m.oak.map=wood;
  function add(geo,material,x,y,z,parent=scene){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
  const cube=new T.BoxGeometry(1,1,1);
  function box(x,y,z,w,h,d,material,parent=scene){const o=add(cube,material,x,y,z,parent);o.scale.set(w,h,d);return o}
  function tube(x,y,z,rt,rb,h,material,parent=scene){return add(new T.CylinderGeometry(rt,rb,h,20),material,x,y,z,parent)}
  function oval(x,y,z,w,h,d,material,parent=scene){const o=add(new T.SphereGeometry(1,18,12),material,x,y,z,parent);o.scale.set(w/2,h/2,d/2);return o}
  function solid(x,z,w,d){obstacles.push({x,z,w,d})}
  function finishCut(material){if(!cutMaterials.includes(material))cutMaterials.push(material);return material}
  function wall(x,z,w,d,y0=0,y1=ceiling,material=m.wall){
    const o=box(x,(y0+y1)/2,z,w,y1-y0,d,finishCut(material));
    if(material===m.wall){
      // Anchor the relief in centimetres so it continues across lintels and window openings.
      const geo=o.geometry=cube.clone(),{position,normal,uv}=geo.attributes;
      for(let i=0;i<uv.count;i++){
        const X=x+position.getX(i)*w,Y=y0+(position.getY(i)+.5)*(y1-y0),Z=z+position.getZ(i)*d;
        uv.setXY(i,(Math.abs(normal.getX(i))>.5?Z:X)/18, (Math.abs(normal.getY(i))>.5?Z:Y)/18)
      }
    }
    if(y0<100&&y1>120)solid(x,z,w,d)
  }
  function floor(x,z,w,d,t,repeatX,repeatZ,c){
    const tx=t.clone();tx.needsUpdate=true;tx.repeat.set(repeatX,repeatZ);const material=mat(c,{map:tx});
    const o=add(new T.PlaneGeometry(w,d),material,x,.05,z);o.rotation.x=-Math.PI/2;o.castShadow=false;return material
  }
  const floors=[floor(275,348.5,550,697,wood,2.1,2.9,0xf5dfc2)];
  const originalFloor=floors[0].map,finishMaps={};
  function referenceFinish(id){
    if(finishMaps[id])return finishMaps[id];
    const wallpaper=id==='wall',c=document.createElement('canvas'),s=wallpaper?256:1024;
    c.width=c.height=s;
    const g=c.getContext('2d'),im=g.createImageData(s,s),p=im.data,tau=2*Math.PI;
    let seed=wallpaper?1681:31907;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    // Periodic value noise keeps fibres and pore detail continuous at the tile edges.
    function noise(nx,ny){
      const a=Float32Array.from({length:nx*ny},()=>random()*2-1);
      return (u,v)=>{
        let x=(u-Math.floor(u))*nx,y=(v-Math.floor(v))*ny,i=Math.floor(x),j=Math.floor(y);
        x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);
        const k=(i+1)%nx,l=((j+1)%ny)*nx;j*=nx;
        return (a[j+i]*(1-x)+a[j+k]*x)*(1-y)+(a[l+i]*(1-x)+a[l+k]*x)*y
      }
    }
    const thread=noise(92,8),slub=noise(85,55),drift=noise(12,5),pores=noise(413,38),grain=noise(37,6);
    const boards=Array.from({length:12},()=>({phase:random(),bias:random()*11-5,kx:.18+random()*.64,ky:.19+random()*.62,knot:random()>.24}));
    const offsets=[.10,.55,.31,.84,.16,.68];
    for(let y=0;y<s;y++)for(let x=0;x<s;x++){
      const u=x/s,v=y/s,k=(y*s+x)*4;let value;
      if(wallpaper){
        const a=u+.0035*drift(u,v),r=thread(a,v);
        value=11*r+10*slub(a,v)+5*Math.sin(tau*(77*a+.14*r))+(random()-.5)*8;
        p[k]=207+value;p[k+1]=201+value;p[k+2]=197+value
      }else{
        const col=Math.floor(6*u),a=u*6-col,along=v*2+offsets[col],row=Math.floor(along)%2,b=along-Math.floor(along),board=boards[2*col+row];
        const dx=a-board.kx,dy=(b-board.ky)*5.6,dist=Math.sqrt(dx*dx+dy*dy);
        const bend=board.knot?Math.exp(-dist*dist*4):0;
        const flow=a+.034*Math.sin(tau*(b+board.phase))+.038*grain(a*.42+board.phase,b*.5)+dx*bend*.85;
        const rings=.5+.5*Math.cos(tau*(flow*9+.36*Math.sin(flow*12+board.phase*9)));
        const seam=Math.min(a,1-a)*s/6<1.6||Math.min(b,1-b)*s/2<1.5;
        const knot=board.knot?Math.exp(-dist*dist*110)*(17+9*Math.cos(dist*85)):0;
        value=board.bias+7*grain(flow*.5+board.phase,b*.45)-8*Math.pow(rings,4)+10*pores(flow/6+board.phase,b/2)+4*(random()-.5)-knot-(seam?16:0);
        p[k]=187+value;p[k+1]=170+value;p[k+2]=145+value
      }
      p[k+3]=255
    }
    g.putImageData(im,0,0);
    const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    if(!wallpaper)map.repeat.set(550/114,697/236); // 19 cm boards, 118 cm between end joints.
    return finishMaps[id]=map
  }
  function setFinish(id,color,textured){
    const material=id==='floor'?floors[0]:m[id];
    const map=textured?referenceFinish(id):id==='floor'?originalFloor:material===m.wall?null:material.map;
    material.color.set(textured?0xffffff:color);
    if(material.map!==map){material.map=map;material.needsUpdate=true}
    if(id==='wall'){const bump=textured?map:null;if(material.bumpMap!==bump){material.bumpMap=bump;material.bumpScale=.075;material.needsUpdate=true}}
  }
  function finishPreview(id){
    const c=document.createElement('canvas'),source=referenceFinish(id).image;c.width=c.height=72;
    const size=id==='wall'?94:360;c.getContext('2d').drawImage(source,0,0,size,size,0,0,72,72);
    return c.toDataURL()
  }
  floor(468.5,385,163,290,tile,3,5,0xdfdace).polygonOffset=true;
  const raiseTile=()=>{scene.children[scene.children.length-1].position.y=.35};
  raiseTile();floor(415,614,270,166,tile,5,3,0xe3ded3);raiseTile();
  floor(-60,243,120,296,tile,2,5,0xcac8bb);
  box(275,-6,348,562,12,710,m.seam);box(-60,-6,243,120,12,296,m.seam);
  // External walls, internal partitions, lintels and glazed openings.
  wall(275,-4,558,8);wall(554,268,8,544);wall(554,657,8,80);wall(275,701,558,8);
  wall(-4,54,8,108);wall(-4,346,8,184);wall(-4,636,8,122);
  wall(140,325,280,8);wall(280,436,8,222);wall(280,663,8,68);
  wall(468.5,240,163,8);wall(387,300,8,120);wall(387,481,8,98);wall(468.5,530,163,8);
  for(const [x,z,len] of [[554,579,78],[280,590,80],[387,396,72],[-4,211,88]])wall(x,z,8,len,211,270);
  const frame=finishCut(mat(0xf0f0e5)), windowGlass=finishCut(m.glass.clone());
  function windowAt(z,len){
    const sill=45,thickness=3;
    wall(-4,z,8,len,0,sill-thickness);
    solid(-4,z,8,len);
    box(1,sill-thickness/2,z,10,thickness,len,frame).name='Подоконник';
    wall(-4,z,8,len,219,270);box(-3,(219+sill)/2,z,2,219-sill,len,windowGlass);
    for(const zz of [z-len/2,z,z+len/2])box(-2,(219+sill)/2,zz,5,219-sill,3,frame);
    for(const yy of [sill+2,218])box(-2,yy,z,6,4,len,frame)}
  windowAt(137.5,59);windowAt(506,136);
  for(const z of [95,391])box(-60,50,z,120,98,4,frame);box(-120,49,243,5,98,296,frame);
  function door(x,z,width,sign,angle,glass=false){
    const p=new T.Group();scene.add(p);p.position.set(x,0,z);
    const panel=box(0,103,sign*width/2,4,206,width,glass?windowGlass:finishCut(mat(0xd5c3a9)),p);
    if(glass){for(const zz of [0,sign*width])box(0,103,zz,5,206,4,frame,p);for(const yy of [3,204])box(0,yy,sign*width/2,5,5,width,frame,p)}
    const grip=box(3.1,98,sign*(width-11),4,3,12,finishCut(mat(0x726958)),p);
    const door={p,width,sign,angle,open:true,target:angle};p.rotation.y=angle;doors.push(door);
    for(const a of p.children){a.userData.action={type:'door',door};handles.push(a)}return panel
  }
  door(280,628,78,-1,-1.34);door(387,431,70,-1,1.4);door(0,254,85,-1,-1.42,true);
  box(550,103,579,4,206,75,finishCut(mat(0x8b7b68)));box(546,99,548,4,4,10,finishCut(mat(0x7d7770)));
  const lampShade=mat(0xf7ecce),black=m.dark;
  function light(id,name,x,y,z,power,range,initial=true,source=null){
    const emitter=mat(0xffe6bd,{emissive:0xffd998,emissiveIntensity:0});
    const l=source??new T.PointLight(0xffdeb4,0,range,1.6);l.position.set(x,y,z);scene.add(l);
    groups[id]={name,l,emitter,power,on:initial,fixtures:[]};return emitter
  }
  function action(mesh,type,id){mesh.userData.action={type,id};handles.push(mesh);return mesh}
  function fixture(id,x,y,z,r,h=4){const o=tube(x,y,z,r,r,h,groups[id].emitter);action(o,'light',id);groups[id].fixtures.push(o);return o}
  function switchAt(id,x,z,normal){
    const plate=box(x,102,z,normal==='x'?3:10,12,normal==='x'?10:3,m.white);
    const s=box(x+(normal==='x'?-1.7:0),103,z+(normal==='z'?-1.7:0),normal==='x'?1.6:6,7,normal==='x'?6:1.6,m.sage);
    action(plate,'light',id);action(s,'light',id)
  }
  function socket(name,x,y,z,side,count=2){
    const p=new T.Group();scene.add(p);p.position.set(x+.7*Math.sin(side),y,z+.7*Math.cos(side));p.rotation.y=side;
    const f=box(0,0,0,7*count+2,8,1.4,m.white,p);const info={type:'socket',name};f.userData.action=info;handles.push(f);
    for(let i=0;i<count;i++){const xx=(i-(count-1)/2)*7;const disc=oval(xx,0,1.05,5,5,1.3,m.seam,p);disc.userData.action=info;
      for(const dx of [-1,1])box(xx+dx,0,1.8,.7,1,.6,m.dark,p)}
    sockets.push(f)
  }
  function feet(x,z,w,d,h,material=m.oak){
    for(const sx of [-1,1])for(const sz of [-1,1])box(x+sx*(w/2-5),h/2,z+sz*(d/2-5),4,h,4,material)
  }
  function plant(x,z,size,surface=0){
    tube(x,surface+size*.22,z,size*.25,size*.19,size*.44,m.white);
    for(let i=0;i<8;i++){const a=i*2.4;const o=oval(x+Math.sin(a)*size*.16,surface+size*(.6+(i%3)*.10),z+Math.cos(a)*size*.15,size*.19,size*.54,size*.14,m.leaf);o.rotation.z=Math.sin(a)*.55;o.rotation.x=Math.cos(a)*.55}
  }
  function desk(x,w,id){
    solid(x,32,w,60);feet(x,32,w,60,72,m.dark);box(x,74,32,w,4,60,m.oak);
    box(x,90,11.5,5,26,4,m.dark);box(x,78,14,22,2,12,m.dark);
    box(x,105,15,51,30,3,m.dark);
    const display=document.createElement('canvas');display.width=256;display.height=144;
    const ctx=display.getContext('2d'),sky=ctx.createLinearGradient(0,0,256,144);
    sky.addColorStop(0,id==='desk1'?'#9dbeb8':'#a2b3c9');sky.addColorStop(1,'#e0d4b8');
    ctx.fillStyle=sky;ctx.fillRect(0,0,256,144);
    for(const [color,y] of [['#7c958b',83],['#506c70',110]]){
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,y);
      ctx.bezierCurveTo(95,y-62,155,y+28,256,y-33);ctx.lineTo(256,144);ctx.lineTo(0,144);ctx.fill();
    }
    const pixels=new T.CanvasTexture(display);pixels.encoding=T.sRGBEncoding;
    add(new T.PlaneGeometry(48,27),new T.MeshBasicMaterial({map:pixels}),x,105,16.55);
    box(x,77,43,33,1.4,11,m.dark);oval(x+23,77,42,5,2.2,8,m.dark);
    tube(x,23,85,3,3,39,m.metal);tube(x,6,85,18,19,3,m.dark);
    oval(x,46,85,43,9,41,m.sage);box(x,66,103,40,36,5,m.sage);solid(x,88,37,35);
    const lx=x-w/2+13;tube(lx,78,24,7,8,3,m.dark);tube(lx,94,24,1.5,1.5,32,m.brass);
    light(id,'Стол '+w+' см',lx,105,33,.52,115,false);const hood=tube(lx,112,29,5,10,10,m.sage);action(hood,'light',id);fixture(id,lx,107,29,8,1.5);
    socket('Стол '+w+' см · четыре розетки и Ethernet',x+w/2-17,89,0,0,4)
  }
  desk(72,140,'desk1');desk(214,120,'desk2');
  box(147,88,45,3,74,88,m.sage);plant(167,52,16,76);
  // Kitchen, peninsula, seats and appliances.
  // The main run starts at x=302. Three 60 cm bays end at the blind corner.
  // The return starts at z=62: filler 10, dishwasher 45, sink 61, refrigerator 60.
  const coffeeX=332,ovenX=392,microX=452;
  const graphite=mat(0x303433,{roughness:.48}),blackGlass=mat(0x182122,{roughness:.18,metalness:.18});
  const enamel=mat(0xc9c5b8,{roughness:.52}),steel=mat(0x9ea5a1,{metalness:.52,roughness:.36});
  const counterStone=mat(0xeee9dd,{roughness:.54}),splash=mat(0xe4ddce,{roughness:.68});
  const veneer=mat(0xc39a70,{roughness:.55}), edge=mat(0x847460);
  // Continuous grain for veneered panels. Floorboard seams belong only on the floor.
  const grainCanvas=document.createElement('canvas');grainCanvas.width=256;grainCanvas.height=512;
  const grain=grainCanvas.getContext('2d');grain.fillStyle='#fffaee';grain.fillRect(0,0,256,512);
  for(let i=0;i<210;i++){
    const x=(i*67.3)%256,bend=Math.sin(i*1.73)*4;
    grain.strokeStyle=i%4?'rgba(130,87,46,.13)':'rgba(115,76,45,.24)';
    grain.lineWidth=i%5===0?1.5:.7;grain.beginPath();grain.moveTo(x,0);
    grain.bezierCurveTo(x+bend,164,x-bend*2,345,x+bend,512);grain.stroke();
  }
  veneer.map=new T.CanvasTexture(grainCanvas);veneer.map.encoding=T.sRGBEncoding;
  const ceramic=mat(0xe8dfce,{roughness:.36}),rackMetal=mat(0x69716c,{roughness:.32,metalness:.5});
  function appliance(name,x,y,z,rotation=0){
    const g=new T.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=rotation;scene.add(g);return g
  }
  function faceDial(parent,x,y,z,r,material=steel){
    const dial=tube(x,y,z,r,r,1.3,material,parent);dial.rotation.x=Math.PI/2;return dial
  }
  function clockFace(parent,x,y,z,width,height,readout){
    const c=document.createElement('canvas');c.width=180;c.height=64;
    const ctx=c.getContext('2d');ctx.fillStyle='#192220';ctx.fillRect(0,0,180,64);
    ctx.fillStyle='#e2e8dc';ctx.font='40px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(readout,90,32);
    const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
    add(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}),x,y,z,parent)
  }
  function cup(parent,x,y,z,r){
    tube(x,y+3,z,r,r*.75,6,ceramic,parent);tube(x,y+6.04,z,r*.82,r*.82,.12,mat(0x654733),parent);
    add(new T.TorusGeometry(r*.65,.64,8,18),ceramic,x+r,y+3.4,z,parent)
  }
  // Recessed plinth and drawer reveals continue around the corner.
  solid(426,31,248,62);solid(520,150,60,176);solid(329.5,115.5,55,107);
  box(426,5,28,246,10,53,edge);box(524,5,149,50,10,174,edge);
  for(const [x,w] of [[coffeeX,60],[microX,60]]){
    box(x,50,29.3,w-.5,80,56.5,m.front);
    for(const [y,h] of [[24,27],[51.8,27],[78,22.7]])box(x,y,59.2,w-.7,h,1.8,m.front);
    box(x,88.6,58.4,w-.8,1.7,1.1,edge)
  }
  // The return hides most of this bay. Only a fixed scribe touches the drawer run.
  box(516,50,29.3,67.5,80,56.5,m.front);
  box(486.05,50,59.2,7.9,79.8,1.8,m.front).name='Добор нижнего угла';
  box(520.1,50,60.9,59.8,80,2.1,m.front);
  // Oven has its own open carcass and one shallow pan drawer below.
  for(const x of [363,421])box(x,50,30,1.8,80,58,m.front);
  box(ovenX,25.9,30,56,1.8,58,m.front);box(ovenX,18,59.2,59.2,15,1.8,m.front);
  const oven=appliance('Духовка',ovenX,27,0);
  box(0,29,30.5,55.8,57.4,54,graphite,oven);box(0,29.7,59.6,59,59.4,2.1,blackGlass,oven);
  box(0,26,60.9,48,35,.6,mat(0x343d3c,{roughness:.19}),oven);
  for(const y of [16,25])box(0,y,61.25,39,.32,.15,rackMetal,oven);
  for(const x of [-21,21]){box(x,46.6,62.2,2.2,2,3.8,steel,oven);faceDial(oven,x,54,61.3,2.1)}
  box(0,46.6,64.4,46,2,2,steel,oven);clockFace(oven,0,54,60.85,10,3.5,'12:40');
  const counterTop=94,slabThickness=4;
  function counter(x,z,w,d){box(x,counterTop-slabThickness/2,z,w,slabThickness,d,counterStone)}
  counter(426,31,248,62);
  const hob=appliance('Варочная панель',ovenX,counterTop,31);
  box(0,.35,0,56.8,.7,49,blackGlass,hob);
  for(const [x,z,r] of [[-13,-11,8.4],[13,-11,7.6],[-13,10,7.5],[13,10,8.1]]){
    const ring=add(new T.TorusGeometry(r,.18,6,40),steel,x,.8,z,hob);ring.rotation.x=Math.PI/2
  }
  // An actual opening in the stone surrounds the recessed sink.
  counter(520,94,60,64);counter(520,173,60,10);
  counter(495,147,10,42);counter(545,147,10,42);
  box(520,50,67,58,80,9.7,m.front);
  const dishwasher=appliance('Посудомоечная машина',520,10,94.5,-Math.PI/2);
  box(0,39.8,0,44.1,79.6,55.5,graphite,dishwasher);box(0,38.2,28.7,44.4,76.4,1.9,m.front,dishwasher);
  box(0,77.8,28.3,44,2.7,1.8,steel,dishwasher);
  for(const z of [117.9,177.1])box(520,50,z,56,80,1.8,m.front);
  box(520,11,147.5,56,2,58.4,m.front);
  box(491,49,147.5,2,78,59.9,m.front);
  const sink=appliance('Мойка',520,94,147);
  box(0,-16,0,40,1.2,42,steel,sink);
  for(const x of [-19.5,19.5])box(x,-7.8,0,1,16,42,steel,sink);
  for(const z of [-20.5,20.5])box(0,-7.8,z,40,16,1,steel,sink);
  tube(0,-15.25,2,2.2,2.2,.35,graphite,sink);
  tube(23,11,-11,1.5,1.9,22,steel,sink);box(15,21.5,-11,16,2.8,2.8,steel,sink);tube(7,19.9,-11,1.4,1.4,3.5,steel,sink);
  const fridge=appliance('Холодильник',520,0,208,-Math.PI/2);
  box(0,114.5,0,59.3,229,56.5,graphite,fridge);
  for(const [y,h] of [[44,69],[154.19,149.38]])box(0,y,28.8,59.4,h,2,m.front,fridge);
  box(-25,116,30.2,1.2,58,1.5,edge,fridge);box(-25,62,30.2,1.2,19,1.5,edge,fridge);
  // A shallow stone backsplash and a timber-lined coffee niche.
  for(const [left,right,top] of [[362,422,161.2],[422,482,136],[482,548,158]]){
    box((left+right)/2,(counterTop+top)/2,1,right-left,top-counterTop,2,splash)
  }
  box(549,126,89,2,64,178,splash).name='Фартук у мойки';
  box(coffeeX,137,1.1,60,86,2.2,veneer);
  for(const x of [302.9,361.1])box(x,136.5,17.5,1.8,85,35,veneer);
  box(coffeeX,158,17,56.4,2,32,veneer);
  const mugShelf=appliance('Чашки на полке',coffeeX,159,16);
  for(const x of [-15,-2,11])cup(mugShelf,x,0,0,3.3);
  const tier=227,cap=ceiling-2,seam=.24,frontThickness=1.8;
  for(const [x,bottom] of [[coffeeX,179],[ovenX,165],[microX,175]]){
    const height=tier-bottom;
    box(x,(bottom+tier)/2,17,59.3,height,33,m.front);
    box(x,(bottom+tier)/2,34.9,60-seam,height-seam,frontThickness,m.front);
    box(x,(tier+cap)/2,17,59.7,cap-tier,34,m.front);
    box(x,(tier+cap)/2,34.9,60-seam,cap-tier-seam,frontThickness,m.front);
  }
  box(392,ceiling-1,17.9,180,2,35.8,m.front);
  // The diagonal front joins the two 35 cm deep runs without a blind pocket.
  const diagonalStart={x:482,z:35.8},diagonalEnd={x:515,z:68.8};
  function cornerBoard(y,height,material,setback=0){
    const cornerShape=new T.Shape();
    const offset=setback*Math.SQRT2;
    [[482,0],[550,0],[550,69],[diagonalEnd.x+.2+offset,69],[482,diagonalStart.z-offset]].forEach(([x,z],i)=>{
      if(i===0)cornerShape.moveTo(x,-z);else cornerShape.lineTo(x,-z)
    });cornerShape.closePath();
    const geometry=new T.ExtrudeGeometry(cornerShape,{depth:height,bevelEnabled:false});
    geometry.rotateX(-Math.PI/2);return add(geometry,material,0,y,0)
  }
  for(const y of [158,190,225.2])cornerBoard(y,1.8,m.front,2.1);
  cornerBoard(tier,cap-tier,m.front,2.1);cornerBoard(cap,ceiling-cap,m.front);
  box(515.8,192.5,1.5,66,69,2,veneer);box(548.6,192.5,35,2,69,68,veneer);
  box(483,192.5,16.3,1.8,69,32.4,m.front);box(534,192.5,68,31.8,69,1.8,m.front);
  for(const [x,z,r] of [[522,23,11],[531,48,8]]){
    for(let i=0;i<3;i++)tube(x,193+i*2.7,z,r,r*.75,3.8,ceramic)
  }
  function upperDoor(label,x,z,width,sign,closedAngle,angle){
    const p=new T.Group();scene.add(p);p.position.set(x,0,z);p.rotation.y=closedAngle;
    const leaf=box(frontThickness/2,192.5,sign*width/2,frontThickness,tier-158-seam,width,m.front,p);
    const state={p,width,sign,closedAngle,angle,open:false,target:closedAngle,label};
    leaf.userData.action={type:'door',door:state};doors.push(state);handles.push(leaf);
  }
  const diagonalWidth=Math.hypot(diagonalEnd.x-diagonalStart.x,diagonalEnd.z-diagonalStart.z)-seam;
  const hingeX=diagonalEnd.x-seam/2*Math.SQRT1_2,hingeZ=diagonalEnd.z-seam/2*Math.SQRT1_2;
  upperDoor('Угловой шкаф',hingeX,hingeZ,diagonalWidth,-1,Math.PI/4,Math.PI*.72);
  const topDiagonal=appliance('Верхний диагональный фасад',hingeX,0,hingeZ,Math.PI/4);
  box(frontThickness/2,(tier+cap)/2,-diagonalWidth/2,frontThickness,cap-tier-seam,diagonalWidth,m.front,topDiagonal);
  // Return run: closed storage, drying rack over the bowl, then the fridge bridge.
  for(const [start,end] of [[69,117],[117,178],[178,238]]){
    const deep=start===178?60:35,base=start===178?229:tier;
    box(550-(deep-2.2)/2,(base+cap)/2,(start+end)/2,deep-2.2,cap-base,end-start-.4,m.front);
    box(550-deep+frontThickness/2,(base+cap)/2,(start+end)/2,frontThickness,cap-base-seam,end-start-seam,m.front);
    box(550-deep/2,ceiling-1,(start+end)/2,deep,2,end-start,m.front)
  }
  box(533.6,192.5,93,32.4,69,47.5,m.front);
  box(515+frontThickness/2,192.5,93,frontThickness,69-seam,48-seam,m.front);
  const dryingX=532.5,dryingZ=147.5;
  for(const z of [117.9,177.1])box(533.6,192.5,z,32.4,69,1.8,m.front);
  box(548.7,192.5,dryingZ,2,69,60.5,veneer);
  for(const y of [158.9,194.6,226.1])box(533.6,y,dryingZ,32.4,1.8,57.4,y===158.9?m.front:veneer);
  box(dryingX,160.8,dryingZ,29,.9,53,steel).name='Поддон сушилки';
  for(const x of [522.5,542.5])box(x,164,dryingZ,.9,1,52,steel);
  for(let z=124;z<=171;z+=4.2)box(dryingX,165,z,22,1,.75,steel);
  for(let z=126;z<=157;z+=4.2){
    const plate=tube(dryingX,175.5,z,10.8,10.1,1.1,ceramic);plate.rotation.x=1.48;
  }
  const dishShelf=appliance('Чашки в сушке',dryingX,195.5,dryingZ);
  for(const z of [-17,-4,9])cup(dishShelf,0,0,z,3.4);
  upperDoor('Шкаф-сушка',515,117+seam/2,61-seam,1,0,-Math.PI*.49);
  const hood=appliance('Вытяжка',ovenX,163,18);
  box(0,0,0,58,3.6,33,steel,hood);box(0,-1.9,1,44,.4,20,graphite,hood);
  for(let x=-19;x<=19;x+=3)box(x,-2.16,1,.65,.25,17,steel,hood);
  const microwave=appliance('СВЧ',microX,136,0);
  box(0,18,17.8,55.5,35,32,graphite,microwave);box(0,18.3,35.6,59,36.6,2,blackGlass,microwave);
  box(-6,18.2,36.8,41,26,1,mat(0x394342,{roughness:.22}),microwave);
  clockFace(microwave,21.3,26,36.75,9.5,3.7,'0:30');faceDial(microwave,21.3,13,37.4,3);
  for(const x of [422.8,481.2])box(x,155,17,1.5,39,33,m.front);
  // The machine faces the open side of the peninsula. A cup fits under the spouts.
  const coffee=appliance('Кофемашина',coffeeX+2,counterTop,37,.68);
  box(0,1.3,0,24,2.6,35,graphite,coffee);box(0,17,-6,23,31,20,graphite,coffee);
  box(0,29.3,4,23.5,11,22,enamel,coffee);box(0,29.7,15.2,18.8,8.2,1.5,blackGlass,coffee);
  clockFace(coffee,-2,30,16.05,9,3,'ESP');faceDial(coffee,6.6,29.6,16.3,1.5);
  box(0,21.6,8,9,4,5,steel,coffee);for(const x of [-2.4,2.4])tube(x,19.1,9,1,1,2.5,steel,coffee);
  box(0,3,10,19,1,13,steel,coffee);for(let x=-7;x<=7;x+=2)box(x,3.6,10,.5,.3,10,graphite,coffee);
  cup(coffee,0,3.8,9,3.3);tube(0,35.6,-7,7.6,8,2.4,blackGlass,coffee);
  counter(329.5,115.5,55,107);box(329.5,45,162,50,90,5,m.front);
  for(let x=306;x<=353;x+=3.1)box(x,46,165,1.8,88,1.4,veneer);
  for(const z of [88,140]){tube(278,69,z,17,17,5,m.oak);feet(278,z,27,27,66,m.dark);solid(278,z,30,30)}
  plant(334,85,20,counterTop);
  light('kitchen','Кухонная столешница',415,150,60,.95,285);
  for(const [x,y,w] of [[coffeeX,156.7,55],[ovenX,160.4,55],[microX,135.5,55]]){
    box(x,y,31,w,.45,1.5,groups.kitchen.emitter)
  }
  box(519,157.7,123.5,1.5,.45,105,groups.kitchen.emitter);
  light('bar','Подвес над стойкой',330,171,115,.8,230);
  for(const z of [88,139]){tube(330,226,z,.65,.65,80,m.dark);const shade=tube(330,183,z,5,14,12,m.sage);action(shade,'light','bar');fixture('bar',330,177,z,12,2)}
  function rug(x,z,w,d,material){box(x,.8,z,w,.8,d,material);for(const sign of [-1,1])box(x,1.3,z+sign*(d/2-5),w-6,.25,1.5,m.linen)}
  rug(169,207,172,87,mat(0xd6c6a9));
  solid(162,283,160,79);feet(162,284,149,65,13);box(162,27,284,158,29,73,m.sage);
  for(const x of [124,200])box(x,45,276,73,14,57,m.sage);
  box(162,63,315,159,61,12,m.sage);for(const x of [85,239])box(x,52,284,9,38,70,m.sage);
  for(const [x,material] of [[107,m.linen],[210,mat(0xb7835f)]]){const p=box(x,67,299,32,31,10,material);p.rotation.x=-.20;p.rotation.z=x===107?-.14:.18}
  light('living','Гостиная',173,235,174,1,390);fixture('living',173,265,174,21);
  // Bedroom, TV, corner dresser, bedside lamps and storage.
  rug(137,445,211,216,mat(0xd0c2ae));solid(137,433,160,200);
  box(137,21,433,160,34,200,m.oak);box(137,45,433,160,20,200,m.white);
  box(137,58,464,161,9,135,m.linen);box(137,64,481,162,4,33,m.sage);box(137,55,333,166,108,5,m.oak);
  for(let x=58;x<=216;x+=7)box(x,78,336.5,2.1,57,1.4,m.oak);
  for(const x of [97,177])oval(x,63,368,69,15,41,m.white);
  for(const [x,id,n] of [[236,'bed1','Левое бра'],[37,'bed2','Правое бра']]){
    solid(x,352,35,35);box(x,26,352,35,47,35,m.oak);box(x,29,370,24,1.2,1.2,m.dark);
    light(id,n,x,127,349,.48,145,false);box(x,134,335,8,13,6,m.brass);
    const shade=tube(x,135,343,6,8,14,m.white);action(shade,'light',id);fixture(id,x,128,343,6,2);
    socket(n+' · розетки у тумбы',x,67,329,0,2)
  }
  // The wall bracket leaves room for the power and data plate behind the TV.
  box(137,148,691,102,60,4,m.dark);box(137,148,688.5,98,56,1,m.screen);
  socket('Телевизор · питание и Ethernet',157,125,697,Math.PI,2);
  box(137,148,695,25,15,4,m.dark);
  solid(223,678.5,100,35);box(223,46,678.5,100,87,35,m.front);
  for(const y of [29,56])box(223,y,660.8,96,1.2,.6,m.seam);
  box(223,76,659.7,20,2,2,m.dark);plant(255,681,25,89.5);
  light('bedroom','Спальня',130,237,576,1,315);fixture('bedroom',130,265,576,19);
  // The lens is a continuous strip flush with the underside of the stretch ceiling.
  const reflectedLight=new T.SpotLight(0xffcc98,0,385,1.08,.9,1.6);
  reflectedLight.target.position.set(138,0,518);scene.add(reflectedLight.target);
  const contour=light('contour','Контур потолка спальни',138,262,518,.65,385,false,reflectedLight);
  const rim=groups.contour;
  const glowCanvas=document.createElement('canvas');glowCanvas.width=2;glowCanvas.height=128;
  const glowContext=glowCanvas.getContext('2d'),fade=glowContext.createLinearGradient(0,0,0,128);
  fade.addColorStop(0,'rgba(255,215,166,.55)');fade.addColorStop(.28,'rgba(255,209,152,.18)');
  fade.addColorStop(1,'rgba(255,209,152,0)');glowContext.fillStyle=fade;glowContext.fillRect(0,0,2,128);
  const glowMap=new T.CanvasTexture(glowCanvas);glowMap.encoding=T.sRGBEncoding;
  const glowMaterial=new T.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  rim.wallGlow=[];
  for(const [x,z,width,depth] of [[138,330.75,275,2.5],[138,695.25,275,2.5],[1.75,513,2.5,362],[274.25,513,2.5,362]]){
    const strip=box(x,ceiling-.22,z,width,.35,depth,contour);strip.castShadow=false;rim.fixtures.push(strip);action(strip,'light','contour');
  }
  for(const [x,z,width,rotation] of [[138,329.15,276,0],[138,696.85,276,Math.PI],[.15,513,368,Math.PI/2],[275.85,513,368,-Math.PI/2]]){
    const wash=add(new T.PlaneGeometry(width,34),glowMaterial,x,253,z);
    wash.rotation.y=rotation;wash.castShadow=wash.receiveShadow=false;rim.wallGlow.push(wash);
  }
  // Entrance with full-height wardrobe, open coat panel and shoe bench.
  solid(353,666,140,60);box(353,120,666,139,239,60,m.front);
  for(const x of [319,388]){box(x,120,635,67.5,235,2,m.front);box(x+(x<353?27:-27),104,633,2,42,2,m.dark)}
  solid(478,679,109,32);box(478,22,679,109,42,31,m.oak);box(478,11,662,101,13,2,m.dark);
  box(478,109,693,109,137,3,m.oak);for(const x of [439,458,477,496,516]){box(x,152,688,2,5,8,m.dark)}
  for(const [x,c] of [[458,m.sage],[497,mat(0xac8d75)]]){oval(x,121,682,23,57,9,c);oval(x-11,126,680,8,33,7,c);oval(x+11,126,680,8,33,7,c)}
  light('hall','Прихожая',457,232,573,.85,275);fixture('hall',457,265,573,15);
  // Bath: lower left washer faces the aisle, tray on the lower right.
  solid(425,504,60,45);box(425,43,504,60,85,45,m.white);
  const drum=tube(425,43,480,21,21,3,m.metal);drum.rotation.x=Math.PI/2;
  const inner=tube(425,43,478,16,16,3,m.screen);inner.rotation.x=Math.PI/2;
  box(425,75,480,54,13,2,m.seam);box(437,76,478,15,5,2,m.screen);
  solid(505,484,81,84);box(505,5,484,81,9,84,m.white);
  box(465,100,484,1.5,190,80,m.glass);box(465,194,484,2,2,81,m.metal);
  tube(543,141,490,1.4,1.4,113,m.metal);box(532,197,490,24,2.5,2.5,m.metal);tube(521,194,490,9,9,3,m.metal);
  // Service ledge follows the inset on the source photo.
  wall(538,298,23,111);box(512,48,283,25,78,43,m.white);oval(495,37,283,48,28,39,m.white);oval(490,51,283,36,4,29,m.seam);solid(504,283,61,40);
  box(523,65,393,47,50,53,m.front);oval(520,94,393,49,13,50,m.white);oval(516,100,393,35,3,34,m.seam);solid(522,393,49,52);
  box(545,151,393,3,66,50,m.metal);box(542.5,151,393,1,61,45,mat(0xa6c5c6,{metalness:.45,roughness:.22}));
  light('mirror','Зеркало ванной',529,160,392,.48,135,false);const strip=box(540,185,393,3,3,49,groups.mirror.emitter);action(strip,'light','mirror');
  light('bath','Ванная',446,235,378,.86,250);fixture('bath',446,266,378,12);
  for(const [id,x,z,n] of [['hall',548.5,644,'x'],['bedroom',274.5,542,'x'],['contour',274.5,529,'x'],['bath',381.5,354,'x'],['living',408,234.5,'z'],['kitchen',421,234.5,'z'],['bar',434,234.5,'z']])switchAt(id,x,z,n);
  socket('Гостиная · у подлокотника',260,34,321,Math.PI);socket('Прихожая · пылесос',550,63,675,-Math.PI/2);
  socket('Кухня · кофемашина',351,112,2.2,0);
  socket('Кухня · малая техника',548,112,91,-Math.PI/2);
  socket('Кухня · посудомойка и духовка',468,112,2,0);
  // A bathroom tile grid and a framed print give the room views a sense of scale.
  const grout=finishCut(mat(0xc9c6bb)), stone=finishCut(mat(0xdcd9d0));
  box(547,107,475,2,211,98,stone);
  for(let y=42;y<213;y+=42)box(545.8,y,475,.7,1,98,grout);
  for(const z of [444,487,524])box(545.8,107,z,.7,211,1,grout);
  const art=document.createElement('canvas');art.width=384;art.height=256;
  const paint=art.getContext('2d');paint.fillStyle='#e7e0cc';paint.fillRect(0,0,384,256);
  paint.fillStyle='#b98155';paint.beginPath();paint.arc(281,75,31,0,2*Math.PI);paint.fill();
  for(const [color,y,lift] of [['#adb39b',128,44],['#788974',161,58],['#506c63',193,32]]){
    paint.fillStyle=color;paint.beginPath();paint.moveTo(0,y);
    paint.bezierCurveTo(93,y-lift,131,y+lift,207,y);paint.bezierCurveTo(281,y-lift,335,y+18,384,y-13);
    paint.lineTo(384,256);paint.lineTo(0,256);paint.fill();
  }
  const printTexture=new T.CanvasTexture(art);printTexture.encoding=T.sRGBEncoding;
  const artFrame=finishCut(mat(0xa08263));
  box(160,161,319,87,59,3,artFrame);
  const print=add(new T.PlaneGeometry(82,54),finishCut(mat(0xffffff,{map:printTexture})),160,161,317.3);
  print.rotation.y=Math.PI;
  const curtain=finishCut(mat(0xdcd8c8));
  for(const [z,len] of [[443,17],[567,16],[114,12]]){
    for(let i=0;i<5;i++)tube(6+(i%2)*2,132,z+i*len/5,3.8,4,247,curtain)
  }
  plant(22,308,46);
  return {m,floors,setFinish,finishPreview,groups,doors,handles,sockets,obstacles,cutMaterials,clipping};
}



