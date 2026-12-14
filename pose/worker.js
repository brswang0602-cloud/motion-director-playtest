// TensorFlow.js is loaded here only on demand. All files are served by this origin.
let model
async function init(){
  importScripts('tf.min.js','tf-backend-wasm.min.js')
  const base=new URL('.',self.location.href).href
  tf.wasm.setWasmPaths(base)
  // One thread works on static hosts without cross-origin isolation.
  tf.wasm.setThreadsCount(1)
  const ok=await tf.setBackend('wasm')
  if(!ok)throw Error('WASM unavailable')
  await tf.ready()
  model=await tf.loadGraphModel(base+'model.json')
}
self.onmessage=async({data})=>{
  try{
    if(data==='init'){
      await init()
      self.postMessage('ready')
      return
    }
    const output=tf.tidy(()=>{
      const input=tf.browser.fromPixels({data:new Uint8Array(data),width:192,height:192})
      return model.predict(input.expandDims())
    })
    try{
      const points=await output.data()
      self.postMessage(Array.from(points))
    }finally{output.dispose()}
  }catch(err){
    self.postMessage({error:String(err.message)})
  }
}
