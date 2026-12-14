'use strict'
// Pressure-sensitive overlay. The path centre and the annotated arc samples
// stay fixed. Width changes depend on distance travelled, never on wall time.
const drawInk = (() => {
  const shapes = new Map()
  const ruler = document.createElementNS('http://www.w3.org/2000/svg','path')
  function smooth(points) {
    if (points.length<2) return ''
    let d='M'+points[0].join(',')
    for (let i=1; i<points.length; i++) {
      const a=points[i-2]||points[i-1],b=points[i-1],c=points[i],e=points[i+1]||c
      d+=' C'+[b[0]+(c[0]-a[0])*.12,b[1]+(c[1]-a[1])*.12,c[0]-(e[0]-b[0])*.12,c[1]-(e[1]-b[1])*.12,c[0],c[1]].join(',')
    }
    return d
  }
  function seal(left,right) {
    const out=new Path2D()
    for (let i=0;i<left.length;i++) {
      if (!i) out.moveTo(...left[i])
      else out.lineTo(...left[i])
    }
    for(let i=right.length-1;i>=0;i--)out.lineTo(...right[i])
    out.closePath()
    return out
  }
  function shape(data,warp,width,kind) {
    const d=Array.isArray(data)?smooth(data):data
    // Multiple subpaths may be disconnected. Keep them disconnected.
    if (typeof d!=='string'||!d||/m/i.test(d.trim().slice(1))) return null
    const key=[d,warp?.toString(),width,kind].join(';')
    if(shapes.has(key))return shapes.get(key)
    ruler.setAttribute('d',d)
    const length=ruler.getTotalLength()
    if(!(length>4))return null
    const trail=kind==='trail'
    const n=Math.min(500,Math.max(12,Math.ceil(length/2.4)))
    const P=[]
    for (let i=0;i<=n;i++) {
      const v=ruler.getPointAtLength(length*i/n)
      P.push(warp?warp.transformPoint(v):v)
    }
    const a=[],b=[],glint=[],edge=[]
    for(let i=0;i<=n;i++){
      const t=i/n,l=length*t,p=P[i],prev=P[i-1]||p,next=P[i+1]||p
      const dx=next.x-prev.x,dy=next.y-prev.y
      const mag=Math.hypot(dx,dy)||1
      const x=dy/mag,y=-dx/mag
      // Fast pickup, firmer middle, taper at lift-off. A fixed nib angle
      // gives different widths on rising and falling strokes.
      const start=Math.sqrt(Math.min(1,Math.max(t/.16,l/20)))
      const end=Math.min(1,Math.max((1-t)/.28,(length-l)/42))**.74
      const load=(.31+.69*start)*(.13+.87*end)
      const slope=.9+.12*(.75*x-.66*y)**2
      const flow=1+.087*Math.sin(6*t+.62)+.053*Math.sin(17*t-.9)
      const w=width*.5*slope*flow*load
      const side=s=>[p.x+x*w*s,p.y+y*w*s]
      a.push(side(1+.024*Math.sin(l*.47)+.021*Math.cos(l*.18)))
      b.push(side(-1+.02*Math.cos(l*.33)))
      if (trail) {
        glint.push(side(.78+.05*Math.sin(t*16)))
        edge.push(side(.75-.17*Math.sin(t*Math.PI)**2))
      }
    }
    const ink={body:seal(a,b),edge:trail?seal(glint,edge):null}
    if (shapes.size>=360) shapes.delete(shapes.keys().next().value)
    shapes.set(key,ink)
    return ink
  }
  return function drawInk(ctx,path,color,width,kind='detail',data=null,warp=null) {
    if (!(width>0))return
    const paper=color==='#c95808',trail=kind==='trail',original=kind==='original'
    const w=width*(trail?2.14:original?1.1:kind==='gesture'?1.06:.92)
    const ribbon=original?null:shape(data,warp,w,kind)
    ctx.save()
    ctx.lineJoin=ctx.lineCap='round'
    ctx.strokeStyle=ctx.fillStyle=color
    if(!paper){
      ctx.shadowColor='#1a1208b3'
      ctx.shadowOffsetY=.86
      ctx.shadowBlur=1.65
    }
    if (ribbon) {
      ctx.fill(ribbon.body)
      if (ribbon.edge) {
        ctx.shadowColor='transparent'
        ctx.globalAlpha*=.31
        ctx.fillStyle=paper?'#ffb452':'#fff1b4'
        ctx.fill(ribbon.edge)
      }
    } else {
      ctx.lineWidth=w
      ctx.stroke(path)
    }
    ctx.restore()
  }
})()
