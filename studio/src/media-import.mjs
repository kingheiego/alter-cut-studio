export const videoAccept = '.mp4,.m4v,.mov,.webm,.mkv,.avi,.mpg,.mpeg,.mts,.m2ts,.ogv';
export const mediaAccept = videoAccept + ',.png,.jpg,.jpeg,.webp';
const videoName = /\.(mp4|m4v|mov|webm|mkv|avi|mpg|mpeg|mts|m2ts|ogv)$/i;
export const pickedFiles = files => Array.from(files, file => ({file,path:file.webkitRelativePath || file.name}));
export const isVideo = file => videoName.test(file.name) || file.type.startsWith('video/');
export const isMedia = file => isVideo(file) || /\.(png|jpe?g|webp)$/i.test(file.name) || /^image\/(png|jpeg|webp)$/.test(file.type);

// Drag data is protected after the event returns. Capture ALL root entries/files
// before awaiting; readEntries() may deliver several batches for a single folder.
export async function droppedFiles(dt){
  const originals=Array.from(dt.files), roots=Array.from(dt.items||[]).filter(i=>i.kind==='file').map(i=>({entry:i.webkitGetAsEntry?.(),file:i.getAsFile()}));
  if(!roots.some(r=>r.entry))return pickedFiles(originals);
  const out=[];
  async function visit(entry,parent=''){
    const path=parent+entry.name;
    if(entry.name.startsWith('.'))return;
    try{
      if(entry.isFile){out.push({file:await new Promise((ok,no)=>entry.file(ok,no)),path});return;}
      const reader=entry.createReader();
      for(;;){const entries=await new Promise((ok,no)=>reader.readEntries(ok,no));if(!entries.length)break;
        for(const child of entries)await visit(child,path+'/');}
    }catch{out.push({path,error:'unreadable'});}
  }
  for(const r of roots){if(r.entry)await visit(r.entry);else if(r.file)out.push(...pickedFiles([r.file]));}
  return out;
}
