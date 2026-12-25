import React,{useRef,useState} from 'react';
import {Icons} from './icons.jsx';
import {say} from './CardTools.jsx';
import {mediaAccept,pickedFiles,droppedFiles,isMedia} from '../media-import.mjs';

const messages={
  format:['未能讀取這個檔案格式','Unreadable file format','읽을 수 없는 파일 형식','このファイル形式は読み取れません'],
  limit:['超過匯入上限','Import limit exceeded','가져오기 한도 초과','読み込み上限超過'],
  busy:['匯入服務忙碌，請稍後再試','Importer busy; try again later','잠시 후 다시 시도하세요','処理中です。後でもう一度お試しください'],
  unreadable:['無法讀取檔案或資料夾','File or folder could not be read','파일 또는 폴더를 읽을 수 없습니다','ファイルまたはフォルダを読み取れません'],
  failed:['未能匯入','Import failed','가져오기 실패','読み込み失敗']
};
export function useMediaIntake(onAsset){
  const active=useRef(false),[progress,setProgress]=useState(null);
  async function begin(getFiles){
    if(active.current)return;
    active.current=true;
    const state={busy:true,total:0,done:0,ok:0,skipped:0,errors:[],name:''};
    const publish=()=>setProgress({...state,errors:[...state.errors]});publish();
    try{
      const entries=await getFiles();
      const files=entries.filter(({file,path,error})=>{
        if(error){state.errors.push([path,error]);return false;}
        if(path.split('/').some(p=>p.startsWith('.'))||!isMedia(file)){state.skipped++;return false;}
        return true;
      }).sort((a,b)=>a.path.localeCompare(b.path,undefined,{numeric:true}));
      state.total=files.length;
      for(const {file,path} of files){
        state.name=path;publish();
        try{
          if(file.size>250*1024*1024)throw Error('limit');
          const folder=path.split('/').slice(0,-1).join('/');
          const response=await fetch('/api/import',{method:'POST',headers:{'x-file-name':encodeURIComponent(file.name),'x-media-folder':encodeURIComponent(folder.slice(0,400))},body:file});
          const result=await response.json();if(!response.ok||!result.id)throw Error(result.error||'failed');
          onAsset(result);state.ok++;
        }catch(err){state.errors.push([path,Object.hasOwn(messages,err.message)?err.message:'failed']);}
        state.done++;
      }
    }catch{state.errors.push(['','unreadable']);}
    finally{active.current=false;state.busy=false;state.name='';publish();}
  }
  return {progress,begin};
}
export function MediaIntake({lang,intake,isMobile=false,compact=false,extraAction=null}){
  const fileRef=useRef(null),folderRef=useRef(null),depth=useRef(0),[over,setOver]=useState(false);
  const s=(...a)=>say(lang,...a),p=intake.progress;
  const change=e=>{const files=pickedFiles(e.target.files);e.target.value='';if(files.length)intake.begin(()=>files);};
  const external=e=>Array.from(e.dataTransfer.types).includes('Files');
  const isCompact=compact&&!isMobile&&!over;
  return <div className={'ac-intake '+(over?'is-over':'')+(isMobile?' is-mobile':'')+(isCompact?' is-compact':'')} data-media-drop
    onDragEnter={e=>{if(external(e)){e.preventDefault();depth.current++;setOver(true);}}}
    onDragOver={e=>{if(external(e)){e.preventDefault();e.dataTransfer.dropEffect=p?.busy?'none':'copy';}}}
    onDragLeave={e=>{if(external(e)&&--depth.current<=0){depth.current=0;setOver(false);}}}
    onDrop={e=>{if(!external(e))return;e.preventDefault();e.stopPropagation();depth.current=0;setOver(false);intake.begin(()=>droppedFiles(e.dataTransfer));}}>
    {!isMobile && !isCompact && <><strong>{s('拖入影片、圖片或資料夾','Drop videos, pictures or a folder','영상, 이미지, 폴더 끌어놓기','動画・画像・フォルダをドロップ')}</strong>
    <small>{s('包括子資料夾；只加入素材庫','Includes subfolders · Library only','하위 폴더 포함 · 라이브러리에만 추가','サブフォルダを含む・素材庫にのみ追加')}</small></>}
    <div className="ac-intake-actions">
      <button type="button" className={'ac-primary-btn ' + (isMobile ? 'full' : 'sm')} disabled={p?.busy} onClick={()=>fileRef.current.click()}>
        <Icons.Plus size={14}/>{isMobile ? s('從手機加入影片或圖片','Add from this device','기기에서 추가','端末から追加') : s('加入影片或圖片','Add media','미디어 추가','素材を追加')}
      </button>
      {!isMobile && <button type="button" className="ac-secondary-btn sm" disabled={p?.busy} onClick={()=>folderRef.current.click()}><Icons.Folder size={13}/>{s('加入資料夾','Add folder','폴더 추가','フォルダを追加')}</button>}
      {extraAction}
    </div>
    <input ref={fileRef} type="file" hidden multiple accept={mediaAccept} onChange={change}/>
    <input ref={folderRef} type="file" hidden multiple webkitdirectory="" onChange={change}/>
    {p&&<div className="ac-import-report"><span role="status">{p.busy?(p.total?`${p.done}/${p.total} · ${p.name}`:s('讀取清單中…','Reading files…','목록 읽는 중…','一覧を読み込み中…')):s(`已加入 ${p.ok} · 略過 ${p.skipped} · 失敗 ${p.errors.length}`,`Added ${p.ok} · Skipped ${p.skipped} · Failed ${p.errors.length}`,`추가 ${p.ok} · 건너뜀 ${p.skipped} · 실패 ${p.errors.length}`,`追加 ${p.ok} · スキップ ${p.skipped} · 失敗 ${p.errors.length}`)}</span>
    {!!p.errors.length&&<details><summary>{s('查看未匯入項目','See failed items','실패 목록','失敗一覧')}</summary>{p.errors.map(([path,code],i)=><div key={i}>{path} — {s(...messages[code])}</div>)}</details>}</div>}
  </div>;
}
