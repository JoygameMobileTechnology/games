// The hinge is fixed to the back of the box. Project the lid cross-section
// onto the screen, including the inner lining as the leading edge rises.
const chest = (() => {
  const palettes = [
    ['#ffbe84', '#d46d46', '#864044', '#ffdf8c', '#d6934b'],
    ['#d8fbff', '#78ade3', '#48559c', '#fff3bf', '#f2b65b'],
    ['#ff9982', '#ed5053', '#982957', '#fff48c', '#ef9929'],
    ['#e4c0ff', '#a76bf2', '#6030a5', '#fff498', '#ffae35'],
  ]
  const ease = n => 1 - (1 - clamp(n, 0, 1)) ** 3
  const duration = 1180
  function paint(canvas, ms) {
    const c = canvas.getContext('2d')
    const [pale, paint, shade, light, brass] = palettes[+canvas.dataset.tier] || palettes[0]
    const edge = '#43294a', gold = '#ffea80'
    const phase = (start, length) => clamp((ms - start) / length, 0, 1)
    const draw = (fill, stroke = edge, width = 2.8) => {
      c.fillStyle = fill
      c.fill()
      if (stroke) {
        c.lineWidth = width
        c.strokeStyle = stroke
        c.stroke()
      }
    }
    const box = (x,y,w,h,r, ...style) => {
      c.beginPath()
      c.roundRect(x,y,w,h,r)
      draw(...style)
    }
    const oval = (x,y,w,h, ...style) => {
      c.beginPath()
      c.ellipse(x,y,w,h,0,0,2*Math.PI)
      draw(...style)
    }
    const shape = (points, ...style) => {
      c.beginPath()
      for (const [x,y] of points) c.lineTo(x,y)
      c.closePath()
      draw(...style)
    }
    const gradient = (top, bottom, ...colors) => {
      const g = c.createLinearGradient(0,top,0,bottom)
      colors.forEach((color,i) => g.addColorStop(i/(colors.length-1), color))
      return g
    }
    const shine = (x,y,r,alpha) => {
      const glow = c.createRadialGradient(x,y,0,x,y,r)
      glow.addColorStop(0, '#fffed9')
      glow.addColorStop(.38, '#ffe679aa')
      glow.addColorStop(1, '#ff995300')
      c.save()
      c.globalAlpha = alpha
      oval(x,y,r,r,glow,null)
      c.restore()
    }
    const sparkle = (x,y,r) => shape([[x,y-r],[x+r*.24,y-r*.22],[x+r*.82,y],
      [x+r*.24,y+r*.22],[x,y+r],[x-r*.24,y+r*.22],[x-r*.82,y],[x-r*.24,y-r*.22]],'#fffce2',null)
    c.setTransform(2,0,0,2,0,0)
    c.clearRect(0,0,360,440)
    c.lineJoin = 'round'
    c.translate(180,0)
    const load = Math.sin(Math.PI*phase(0,290))
    const jump = phase(270,405), hop = 104*jump*(1-jump)
    const settle = Math.sin(phase(675,165)*Math.PI)
    const opening = phase(300,480)
    const angle = 1.89*ease(opening) + .19*Math.sin(2*Math.PI*opening)
    const burst = ease(phase(315,260))*(1-.52*phase(660,500))
    oval(0,318,96-hop*.5,11,'#291d514d',null)
    shine(0,218,174,.27+burst*.55)
    c.save()
    c.translate(0,314-hop)
    c.rotate(-.035*load + .032*Math.sin(2*Math.PI*jump))
    c.scale(1+load*.035+settle*.037,1-load*.062-settle*.058)
    c.translate(0,-314)
    const hinge = 211, depth = 96
    const project = (z,h) => hinge + z*(.32*Math.cos(angle)-Math.sin(angle)) -
      h*(Math.cos(angle)+.32*Math.sin(angle))
    const lip = project(depth,0)
    const high = Math.min(...Array.from({length:25},(_,i) => {
      const t = i*Math.PI/24
      return project(depth*(1-Math.cos(t))/2,29+39*Math.sin(t))
    }))
    const rim = project(depth,29)
    const band = gradient(145,244,light,brass,light)
    // Hinged arched shell and the two metal straps.
    box(-103,high,206,Math.max(7,Math.max(lip,hinge)-high),Math.min(24,(hinge-high)/2),
      gradient(high,Math.max(hinge,lip),pale,paint,shade))
    for(const x of [-82,62]) {
      box(x,high,20,Math.max(6,Math.max(lip,hinge)-high),4,band,edge,2)
      box(x+3,high+3,4,Math.max(2,Math.max(lip,hinge)-high-7),2,'#ffffcb99',null)
    }
    if(rim>high+10) box(-48,high+7,58,5,3,'#ffffffb5',null)
    if(lip<hinge) {
      const h = hinge-lip
      box(-102,lip,204,h,8,band)
      if(h>15) {
        box(-92,lip+6,184,h-11,7,gradient(lip,hinge,shade,paint),edge,2)
        box(-81,lip+11,162,Math.max(2,h-21),6,'#391f5760',null)
        if(h>45) sparkle(0,lip+h/2,Math.min(25,h*.25))
      }
    }
    // The well recedes behind the raised front rail.
    shape([[-98,211],[98,211],[104,245],[-104,245]],brass)
    shape([[-90,216],[90,216],[94,241],[-94,241]],gradient(216,241,'#69314b','#ffd76c'),edge,2)
    if(burst>0) {
      c.save()
      c.globalAlpha = burst
      for(let j=0;j<9;j++) {
        c.save()
        c.translate(0,236)
        c.rotate((j-4)*.31+.06*Math.sin(ms/175+j))
        shape([[-9,0],[-24,-228],[25,-228],[10,0]],gradient(-228,0,'#ffcf6200','#ffe8797a','#fffde9'),null)
        c.restore()
      }
      c.restore()
      shine(0,226,133,burst)
      // Three card backs lift out from behind the rim and fan apart.
      c.save()
      c.beginPath()
      c.rect(-180,0,360,242)
      c.clip()
      const rise = ease(phase(510,460))
      for(const j of [-1,1,0]) {
        c.save()
        c.translate(j*42*rise,291-(119-Math.abs(j)*17)*rise)
        c.rotate(j*.34*rise)
        box(-33,-44,66,88,9,'#fff4c2',edge,2)
        box(-29,-40,58,80,6,j ? '#8464cd' : '#558ae4',null)
        box(-24,-35,48,70,4,'#ffffff1a','#ffebac',1.5)
        oval(0,0,18,18,brass,edge,1.5)
        sparkle(0,0,15)
        c.restore()
      }
      c.restore()
      shine(0,228,105,.86*burst)
    }
    box(-99,241,198,73,13,gradient(241,314,paint,shade))
    box(-94,300,188,11,5,'#49184030',null)
    for(const x of [-82,62]) {
      box(x,247,20,67,5,gradient(247,314,brass,light,brass),edge,2)
      oval(x+10,301,4,4,light,'#885032',1.5)
    }
    box(-104,237,208,16,5,gradient(237,253,light,brass))
    if(lip>hinge) {
      box(-103,Math.max(high,hinge),206,Math.max(2,lip-hinge),4,gradient(hinge,lip,paint,shade))
      for(const x of [-82,62]) box(x,hinge,20,lip-hinge,2,band,edge,2)
    }
    box(-105,lip-7,210,11,4,gradient(lip-7,lip+4,light,brass))
    if(burst>0) shine(0,238,69,burst*.52)
    // Turn the latch and let it settle onto the front of the box.
    const release = ease(phase(110,210))
    c.save()
    c.translate(0,254+18*release)
    c.rotate(Math.sin(release*Math.PI)*.16)
    shape([[-25,-19],[25,-19],[23,11],[0,26],[-23,11]],gradient(-19,26,light,brass))
    c.rotate(release*Math.PI/2)
    oval(0,-3,7,7,edge,null)
    box(-4,-4,8,16,2,edge,null)
    c.restore()
    c.restore()
    if (ms>300) {
      for(let j=0;j<26;j++) {
        const k = phase(320+(j%7)*47,620+(j%4)*107)
        if(k<=0 || k>=1) continue
        const x = (j%2 ? -1 : 1)*(16+(j*83%151))*k
        const y = 225-(240+j*37%260)*k+340*k*k
        c.save()
        c.globalAlpha = Math.sin(Math.PI*k)
        const r = (4+j%6)*c.globalAlpha
        if(j%3) sparkle(x,y,r)
        else oval(x,y,r,r*.85,gold,null)
        c.restore()
      }
    } else if (!ms) {
      sparkle(-77,169,9)
      sparkle(104,201,7)
    }
  }
  return {paint, duration}
})()
