function scaled(data,Typed,scale,width,padded) {
  const result=new Typed(data.length/width*padded)
  for (let i=0;i<data.length;i+=width) {
    const offset=i/width*padded
    for (let j=0;j<width;j++) result[offset+j]=Math.round(data[i+j]*scale)
  }
  return result
}

export function packed(key,data,width) {
  if (key==='NORMAL'||key==='TANGENT') {
    return {data:scaled(data,Int8Array,127,width,4),stride:4}
  }
  if ((key.startsWith('TEXCOORD_') || key==='COLOR_0') && data.every(x=>x>=0&&x<=1)) {
    if (key==='COLOR_0') return {data:scaled(data,Uint8Array,255,width,4),stride:4}
    return {data:scaled(data,Uint16Array,65535,width,width)}
  }
  return {data}
}
