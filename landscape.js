// Mushroom Hollow. Draw on a 576 × 144 pixel grid. Both skies share the
// same landmarks, down to the individual tufts of grass on the bank.
export function meadow(day = false, narrow = false) {
  const width = narrow ? 288 : 576, height = narrow ? 217 : 144
  const pixels = new Uint32Array(width * height)
  const left = narrow ? 223 : 0, top = 144 - height
  const pick = (light,dark) => day ? light : dark
  const colors = new Map()
  function ink(hex) {
    if (!colors.has(hex)) {
      const n = parseInt(hex,16)
      colors.set(hex, 0xff000000 | ((n&255)<<16) | (n&65280) | (n>>16))
    }
    return colors.get(hex)
  }
  function rect(x,y,w,h,color) {
    const a = Math.max(x-left,0), b = Math.min(x-left+w,width)
    if (b<=a) return
    const c = ink(color)
    for (let r=Math.max(y-top,0)*width;r<Math.min(y-top+h,height)*width;r+=width)
      pixels.fill(c,r+a,r+b)
  }
  function spot(x,y,c) { rect(x,y,1,1,c) }
  function sprite(x,y,rows,palette) {
    rows.forEach((row,j) => {
      for(let i=0;i<row.length;i++) if (palette[row[i]]) spot(x+i,y+j,palette[row[i]])
    })
  }
  // Separate random streams keep changes to the sky from moving the plants.
  let seed = 41
  const rand = n => Math.floor(((seed = Math.imul(1664525,seed)+1013904223 >>> 0)/4294967296)*n)
  function fade(y1,y2,from,to) {
    for(let y=y1;y<y2;y++){
      const col = [0,2,4].map(i=>{
        const a = parseInt(from.slice(i,i+2),16), b = parseInt(to.slice(i,i+2),16)
        return Math.round(a+(b-a)*(y-y1)/(y2-y1)).toString(16).padStart(2,'0')
      }).join('')
      rect(0,y,576,1,col)
    }
  }
  const sky = pick(['519fea','92d9f9','ffefbc'],['15193f','404889','ed92a7'])
  fade(top,58,sky[0],sky[1])
  fade(58,105,sky[1],sky[2])
  if(!day) {
    for(let i=0;i<(narrow?240:134);i++) spot(rand(576),rand(82-top)+top,['8e9adf','6576c0','c2caef','fff4ce'][rand(4)])
    for(const [x,y] of [[27,31],[106,19],[203,28],[247,54],[272,14],[351,26],[382,11],[483,38],[507,14],[283,-46],[444,-57],[462,-16],[251,-12]]) {
      rect(x-1,y,3,1,'a1beff');rect(x,y-1,1,3,'a1beff');spot(x,y,'fff6d5')
    }
  }
  // Pixel moon with a narrow strip of warm reflected light, or a square sun.
  const cx = 313, cy = 33
  for(let j=-23;j<=23;j++) for(let i=-23;i<=23;i++) {
    const d = i*i+j*j
    if(day) {
      if(Math.max(Math.abs(i),Math.abs(j))<=12) spot(cx+i,cy+j,Math.abs(i)<10&&Math.abs(j)<10?'fffeda':'fff1a7')
    } else if(d<=155 && (i+5)*(i+5)+(j+4)*(j+4)>117) {
      spot(cx+i,cy+j,d<133?'fffbd2':'ffdf9c')
    }
  }
  const clouds = pick(['fffde8','e3f5fb','bce9fa'],['6668ac','55579c','46488c'])
  function cloud(x,y,s) {
    const shape = [[0,0,50,1],[4,-2,41,2],[11,-4,28,2],[14,-6,10,2],[23,-9,11,5],[25,-10,6,1],[34,-6,3,2],[48,-1,5,1],[56,0,7,1],[-7,0,4,1]]
    for(const [dx,dy,w,h] of shape) {
      rect(x+dx*s,y+dy*s,w*s,h*s,clouds[dy===0?2:1])
      if(dy<0) rect(x+dx*s,y+dy*s,Math.max(1,(w-2)*s),1,clouds[0])
    }
    rect(x+18*s,y+3*s,31*s,1,clouds[1]);rect(x+7*s,y+3*s,6*s,1,clouds[1])
  }
  for(const args of [[-47,31,2],[75,12,1],[204,25,1],[258,62,1],[323,54,2],[440,15,1],[509,38,2],[138,78,2],[299,-9,1],[452,-43,2]]) cloud(...args)
  if(day) {
    for(const [x,y] of [[259,39],[270,34],[274,44],[350,16],[343,21]])
      sprite(x,y,['x...x','.x.x.','..x..'],{x:'506397'})
  }
  seed=481
  // The broad facets of the high ranges are drawn one stepped row at a time.
  function peak(x,y,size,shade,light,snow) {
    let a=x-3,b=x+3,z=x-1
    for(let h=0;h<size;h+=2) {
      a-=rand(5);b+=rand(5);z+=rand(4)-1
      rect(a,y+h,b-a,2,shade)
      rect(a,y+h,z-a,2,light)
      if(h<9 && snow) {
        rect(a,y+h,z-a,2,snow)
        if(h<4) rect(z,y+h,b-z,2,light)
      }
      if(h>8) {
        rect(a+rand(Math.max(1,z-a)),y+h,rand(7)+1,1,shade)
        if (rand(3)===0) rect(z+rand(7),y+h,rand(4)+2,1,light)
      }
    }
  }
  const mount=pick(['89b4d5','aad6e1','fffee9'],['5d5194','8872ae','ebb4cd'])
  rect(0,96,576,16,mount[0])
  for(const [x,y] of [[0,47],[96,78],[130,83],[212,81],[319,81],[358,53],[448,43],[551,38],[244,61],[280,74]])
    peak(x,y,108-y,mount[0],mount[1], y<70 ? mount[2] : null)
  function pine(x,y,h,c,side) {
    rect(x-1,y-h+3,2,h-3,c)
    for(let n=0;n<5;n++) {
      const start=y-h+Math.floor(h*n*.15)
      const size = Math.round(h*(.27+n*.014))
      for(let r=0;r<size;r+=2) {
        const w=Math.round((r/size)*h*(.10+n*.033))
        rect(x-w,start+r,2*w+1,2,c)
        if(side && r<size-2) rect(x-w,start+r,Math.ceil(w*.68),1,side)
      }
    }
  }
  function shore(points,base,trees,shine) {
    for(let j=1;j<points.length;j++) {
      const [a,b]=points[j-1], [c,d]=points[j]
      for(let i=a;i<c;i+=4){
        const y = Math.round(b+(d-b)*(i-a)/(c-a))
        rect(i,y,5,113-y,base)
        pine(i,y+3,rand(trees)+5,base,shine)
      }
    }
  }
  shore([[0,74],[132,89],[201,98],[258,88],[307,104],[384,78],[576,68]],pick('559ba9','464781'),12)
  shore([[0,64],[64,79],[121,96],[190,94],[259,107],[310,110],[369,90],[439,84],[576,63]],pick('397f85','343665'),15,pick('488f91','48477d'))
  const water=pick(['56b7dc','abe9ec','378cb6'],['605997','c887ab','303365'])
  fade(108,144,water[0],water[2])
  for(let i=0;i<245;i++){
    const x=rand(576),y=108+rand(36)
    rect(x,y,1+rand(11),1,water[rand(3)])
  }
  for(let i=0;i<29;i++)rect(cx-15+rand(24),109+rand(27),2+rand(11),1,pick('fff8cd','ffbdaf'))
  const fir=pick(['205758','337663','4d9779'],['1e2450','2b3663','405082'])
  for(const [x,y,h] of [[20,110,74],[39,115,62],[63,114,36],[171,113,22],[187,119,24],[214,114,17],[353,116,44],[339,119,23],[488,91,74],[506,105,91],[544,120,97]]) pine(x,y,h,fir[0],fir[1])
  // Banks, background oaks and the foreground frame.
  const leaf=pick(['20474c','27604c','33804e','63a949','a5cd51','d8e96b'],['141730','192243','21385a','295763','428274','8eac76'])
  function bush(x,y,size,shade=0) {
    const r=size
    rect(x-r,y-r,r*2,r+1,leaf[shade])
    rect(x-r+2,y-r-2,r*2-4,2,leaf[shade+1])
    for(let n=0;n<r*2;n++) {
      const dx=rand(r*2)-r,dy=rand(r)
      const k=dy<r/3?2:dy<r*.67?1:0
      rect(x+dx,y-r+dy-1,rand(4)+1,rand(3)+1,leaf[shade+k])
      if(!rand(3))rect(x+dx,y-r+dy-2,2,1,leaf[shade+k+1])
    }
  }
  function oak(x,y) {
    rect(x-6,y-77,15,77,pick('4d3738','191932'))
    rect(x-5,y-77,3,77,pick('906041','47314b'))
    rect(x,y-64,2,55,pick('754641','2f2136'))
    for(let i=0;i<4;i++){
      rect(x-i*6,y-48-i*6,8,11,pick('67413b','2a213b'))
      rect(x+i*6,y-38-i*6,9,11,pick('67413b','2a213b'))
    }
    for(const a of [[0,-66,25],[21,-54,24],[-20,-57,19],[-32,-71,18],[8,-81,28],[-17,-87,18],[33,-73,25],[-6,-94,20]])bush(x+a[0],y+a[1],a[2],1)
    for(const dx of [-36,-32,-22,17,29]) {
      const yy=y-61+rand(10)
      rect(x+dx,yy,1,16,leaf[1])
      for(let i=0;i<12;i+=2)rect(x+dx-rand(2),yy+i,2,2,leaf[2+rand(2)])
    }
  }
  oak(530,111);oak(-18,139)
  rect(0,105,200,21,leaf[1])
  rect(327,100,249,28,leaf[1])
  rect(321,111,22,18,leaf[0])
  for(let x=-10;x<210;x+=10)bush(x,117+Math.floor(x/20),9+rand(11),1)
  for(let x=330;x<576;x+=8)bush(x,106,8+rand(8),1)
  const wood=pick(['3d273d','663842','975540','c68048','f4b957'],['241a34','422338','723944','a35841','ed9850'])
  const grass=pick(['437643','76b243','afda4f','dcf16a'],['16304a','265052','41835c','83b568'])
  function cliff(x,y,w){
    const rock=pick(['453440','644344','925244','ab6745'],['17192f','2e233a','452e45','5c3745'])
    rect(x,y,w,144-y,rock[1])
    for(let i=x;i<x+w-3;i+=4) {
      for(let j=y;j<143;j+=4)rect(i,j,3+rand(2),3,rock[rand(4)])
      rect(i,y,4,4+rand(6),grass[0]);rect(i,y,4,2+rand(4),grass[1])
    }
    rect(x,y,w,3,grass[2]);rect(x,y,w,1,grass[3])
    for(let i=x;i<x+w-3;i+=4) {
      rect(i,y+rand(3),3,1,grass[1+rand(3)])
      if(!rand(4)) {rect(i,y-2,1,2,grass[3]);spot(i+2,y-1,grass[2])}
    }
  }
  cliff(0,119,179);cliff(137,125,87);cliff(204,133,57)
  cliff(320,127,256);cliff(349,116,227);cliff(380,111,102);cliff(502,106,74)
  // Timber, copper flashing and chimney.
  const bone=pick(['ba7862','dfab73','ffdaa0','fff2c7'],['784358','b86b5d','e39c68','ffd783'])
  const tile=pick(['35244c','59346f','78449e','9956cf','bc7af1','e5aaff'],['211939','40255d','592e88','763baa','a665e7','d79aff'])
  rect(444,18,12,29,wood[0]);rect(445,18,9,27,wood[2])
  for(let i=0;i<5;i++) {
    rect(445+i%2*3,19+i*4,5,2,wood[3]);rect(452,19+i*4,2,1,wood[1])
  }
  rect(442,15,16,5,wood[0]);rect(443,15,14,3,wood[3]);rect(443,15,11,1,wood[4])
  for(const [x,y,w,h] of [[448,10,4,3],[451,7,6,3],[455,3,8,3],[453,-2,10,4],[446,-9,13,6]])
    rect(x,y,w,h,pick('e2effa','7771aa'))
  rect(386,65,73,46,wood[0]);rect(388,71,66,38,bone[0])
  rect(393,71,52,34,bone[2]);rect(393,71,49,29,bone[1])
  for(let i=0;i<35;i++)rect(391+rand(60),80+rand(24),rand(4)+1,1,bone[rand(3)])
  for(const x of [388,407,431,451]) {
    rect(x,74,5,37,wood[1]);rect(x+1,74,2,35,wood[2]);rect(x+1,83,1,16,wood[3])
    rect(x-1,104,7,7,wood[0]);rect(x,105,5,3,wood[2])
  }
  rect(381,67,82,11,wood[1]);rect(383,75,77,4,wood[0])
  for(let i=0;i<9;i++){rect(384+i*9,73,7,8,wood[0]);rect(385+i*9,75,4,4,wood[2]);rect(385+i*9,75,4,1,wood[4])}
  // The purple cap matches the face in the nav. Broad terraced steps,
  // asymmetric highlights and cream spots wrapping across the shingles.
  const tiers=[[21,16],[24,25],[28,32],[33,37],[39,42],[46,46],[53,49],[60,53],[66,57],[70,54],[73,44]]
  for(let i=0;i<tiers.length;i++) {
    const [y,r]=tiers[i],h=(tiers[i+1]?.[0]||75)-y,x=421-r
    rect(x,y,2*r,h,tile[0]);rect(x+2,y+1,2*r-4,h,tile[1])
    if(i>=9)continue
    rect(x+2,y,2*r-6,h,tile[2])
    rect(x+2,y,Math.round(r*1.52),h,tile[3])
    if(i<8)rect(x+2,y,r,h,tile[4])
    rect(x+2,y,i<5?r:r-8,1,tile[5])
    rect(420+r-5,y,4,1,tile[3])
    for(let j=0;j<r/4;j++) {
      const a=rand(r*2-12)+5
      rect(x+a,y+1+rand(h-1),rand(4)+1,1,tile[(a<r?4:a<r*1.5?3:2)-rand(2)])
    }
  }
  for(const [x,y,w,h,s] of [[404,27,12,7,0],[430,32,11,10,0],[452,40,5,7,1],[389,40,12,11,0],[377,56,8,6,0],[403,56,8,7,0],[444,51,12,9,0],[463,60,6,4,1]]) {
    const a=pick(['fff7d6','ffe0ba','c994b8'],['ffe1b7','e7a7bb','b574bf'])
    rect(x+2,y,w-3,h,a[s]);rect(x,y+2,w,h-3,a[s]);rect(x+1,y+h-2,w-2,2,a[s+1])
  }
  for(let i=0;i<21;i++) {
    rect(370+i*5,68,4,1,tile[4]);rect(371+i*5,70,3,2,wood[3])
  }
  const glass=pick(['35486a','68a6b2','d2fff1'],['ee7b27','ffbf41','fff399'])
  function windowPane(x,y) {
    rect(x-1,y-1,13,15,wood[0]);rect(x,y,11,13,wood[2])
    for(let i=0;i<2;i++)for(let j=0;j<2;j++) {
      const a=x+1+i*5,b=y+1+j*6
      rect(a,b,4,5,glass[0]);rect(a,b+1,3,4,glass[1]);rect(a,b+1,2,3,glass[2])
    }
    rect(x-2,y+13,15,2,wood[4]);rect(x-2,y+15,15,2,wood[1])
  }
  // Dormer in the cap.
  rect(410,52,21,16,wood[1]);rect(412,51,17,15,bone[1])
  for(let i=0;i<6;i++){
    rect(406+i*2,54-i*2,29-i*4,4,wood[0]);rect(406+i*2,53-i*2,29-i*4,2,wood[3]);rect(406+i*2,53-i*2,5,1,wood[4])
  }
  windowPane(415,53);windowPane(395,85);windowPane(438,85)
  rect(413,85,17,26,wood[0]);rect(416,82,11,5,wood[0]);rect(415,86,13,25,wood[2])
  for(let x=416;x<427;x+=3)rect(x,87,1,23,wood[3])
  rect(417,88,9,8,wood[0]);rect(418,89,7,6,glass[1]);rect(421,89,1,6,wood[2]);rect(418,92,7,1,wood[2])
  rect(415,106,13,2,wood[1]);rect(425,99,3,3,wood[0]);rect(425,99,2,2,'ffd257')
  for(let i=0;i<4;i++){
    rect(411-i*2,110+i*3,21+4*i,4,wood[1]);rect(411-i*2,110+i*3,21+4*i,2,bone[1]);rect(412-i*2,110+i*3,14+4*i,1,bone[3])
  }
  for(const [x,y] of [[412,124],[395,128],[402,132],[412,136],[390,141]]){
    rect(x,y,18,3,wood[2]);rect(x,y,16,2,bone[1]);rect(x+2,y,6,1,bone[2])
  }
  function fence(x,y,count) {
    for(let i=0;i<count;i++){
      const a=x+i*14
      if(i<count-1)for(const b of [y-8,y-5]){
        rect(a,b,15,3,wood[1]);rect(a,b,15,1,wood[3])
      }
      rect(a,y-12,5,13,wood[0]);rect(a,y-11,3,11,wood[2]);rect(a,y-12,5,1,wood[4])
    }
  }
  fence(327,126,5);fence(458,115,4);fence(84,119,5)
  function lantern(x,y) {
    rect(x+2,y-8,1,10,wood[0]);rect(x,y-1,5,9,wood[0]);rect(x-1,y+1,7,6,wood[0])
    rect(x,y+1,5,5,'fa8223');rect(x+1,y+1,3,4,'ffce4c');rect(x+1,y+2,2,3,'ffffb4')
    rect(x,y+6,5,1,wood[2])
  }
  lantern(376,80);lantern(461,80)
  for(const [x,y] of [[347,124],[488,115],[146,117]]){
    rect(x,y-22,4,23,wood[0]);rect(x,y-22,2,21,wood[2])
    rect(x-11,y-21,16,3,wood[1]);rect(x-11,y-21,16,1,wood[4]);lantern(x-11,y-14)
  }
  for(const [x,y,n] of [[376,114,10],[392,114,7],[444,111,8],[463,114,10],[504,109,10],[529,113,13],[548,116,18],[566,110,21],[482,140,11],[490,142,15],[510,143,19],[531,145,20],[552,144,21],[568,143,23],[0,143,22],[30,146,20],[58,155,25],[176,135,10]]) bush(x,y,n,1)
  function flower(x,y,c) {
    rect(x,y-4,1,5,leaf[3]);rect(x+1,y-2,2,1,leaf[4]);rect(x-1,y-6,3,2,c);spot(x,y-7,c);spot(x,y-5,'fff6be')
  }
  for(const [x,y,w] of [[366,110,38],[432,106,26],[355,129,39],[462,121,35],[516,129,39],[20,128,52],[97,124,46],[149,137,43]]) {
    for(let i=0;i<9;i++)flower(x+rand(w),y+rand(7),['f490c1','ffc73e','fff1ce','bf88fe'][rand(4)])
  }
  for(const [x,y,s] of [[44,134,2],[66,137,1],[78,131,1],[210,132,1],[447,122,1],[466,137,2],[501,124,1],[537,135,2],[496,132,1]]) {
    rect(x-2*s,y-6*s,4*s,6*s,bone[0]);rect(x-s,y-4*s,2*s,4*s,bone[3])
    rect(x-5*s,y-7*s,10*s,3*s,tile[2]);rect(x-4*s,y-9*s,8*s,4*s,tile[3]);rect(x-3*s,y-10*s,6*s,4*s,tile[4])
    rect(x-s,y-9*s,2*s,2*s,'ffe7e7');rect(x-4*s,y-7*s,s,s,'ffe7e7');rect(x+2*s,y-7*s,s,s,'ffe7e7')
  }
  if(!day)for(const [x,y] of [[64,83],[92,105],[159,98],[206,105],[224,123],[318,95],[341,87],[361,104],[481,85],[495,77],[514,95],[560,72],[505,112]]) {
    rect(x-1,y-1,3,3,'936741');spot(x,y,'fff984')
  }
  return {width,height,data:new Uint8ClampedArray(pixels.buffer)}
}

export function drawLandscape(canvas,light=false,narrow=false) {
  const {width,height,data} = meadow(light,narrow)
  canvas.width=width
  canvas.height=height
  canvas.getContext('2d').putImageData(new ImageData(data,width,height),0,0)
}
