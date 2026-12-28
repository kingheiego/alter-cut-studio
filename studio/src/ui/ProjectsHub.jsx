import React, { useState } from 'react';
import { T } from './tr.mjs';
import { LanguageSwitcher } from './HeaderBar.jsx';
import {ProjectPreview} from './ProjectPreview.jsx';
import {UpdateNotice} from './UpdateNotice.jsx';
import { FPS, lengthOf } from '../model.mjs';
import { Icons, Select } from './icons.jsx';
import { say } from './CardTools.jsx';
import {ratioNames} from '../model.mjs';
import {ModalDialog} from './Modals.jsx';
const labels=[
 ['我的專案','全部專案','未分類','最近刪除','新增資料夾','資料夾改名','刪除資料夾','專案改名','移至資料夾','移至最近刪除','還原專案','名稱','取消','確認','刪除資料夾後，專案會移到「未分類」，不會刪除影片或工程。','專案可以從「最近刪除」還原。原片及匯出檔會保留。','這裏暫時沒有專案。','管理專案','儲存中…','已更新','建立或整理短片專案；移動資料夾不會改變剪輯內容。','資料夾'],
 ['My projects','All projects','Unfiled','Recently deleted','New folder','Rename folder','Delete folder','Rename project','Move to folder','Move to trash','Restore project','Name','Cancel','Confirm','Projects in this folder will become unfiled. No projects or media will be deleted.','You can restore this project from Recently deleted. Media and exports are kept.','No projects here yet.','Manage project','Saving…','Updated','Create and organize projects without changing your edit.','Folders'],
 ['내 프로젝트','전체 프로젝트','미분류','최근 삭제','새 폴더','폴더 이름 변경','폴더 삭제','프로젝트 이름 변경','폴더로 이동','휴지통으로 이동','프로젝트 복원','이름','취소','확인','폴더의 프로젝트는 미분류로 이동합니다. 영상과 프로젝트는 삭제되지 않습니다.','최근 삭제에서 복원할 수 있습니다. 원본과 내보낸 파일은 유지됩니다.','아직 프로젝트가 없습니다.','프로젝트 관리','저장 중…','업데이트됨','편집 내용은 그대로 두고 프로젝트를 정리하세요.','폴더'],
 ['マイプロジェクト','すべて','未分類','最近削除した項目','新規フォルダ','フォルダ名を変更','フォルダを削除','プロジェクト名を変更','フォルダへ移動','最近削除した項目へ','プロジェクトを復元','名前','キャンセル','確定','このフォルダのプロジェクトは未分類に移ります。素材やプロジェクトは削除しません。','最近削除した項目から復元できます。素材と書き出しは残ります。','プロジェクトはありません。','プロジェクト管理','保存中…','更新しました','編集内容を変えずにプロジェクトを作成・整理できます。','フォルダ']
];
const pathLabels=[
 {title:'路徑資訊',btn:'檢視路徑資訊',copy:'複製',copied:'已複製',copyFail:'複製失敗，請手動選取',projFile:'專案工程檔 (.json)',projectsDir:'專案工程檔目錄 (projects)',indexFile:'資料夾分類索引檔',dataDir:'本機資料根目錄',belongsTo:'目前所屬分類',folderFiles:'資料夾內專案檔案',folderNote:'Alter Cut 的「資料夾」屬於虛擬分類索引，不會在硬碟另建子資料夾；所有專案工程 .json 均存放在下方 projects 目錄。',projNote:'此專案工程儲存在下方 .json 檔案；資料夾歸屬記錄於索引檔，素材與匯出檔保留在本機資料根目錄。',sectionNote:'此檢視內顯示的專案工程檔案均統一存放於 projects 目錄；分類關係記錄於索引檔。'},
 {title:'Path details',btn:'View path details',copy:'Copy',copied:'Copied',copyFail:'Copy failed, select manually',projFile:'Project file (.json)',projectsDir:'Projects directory (projects)',indexFile:'Folder index file',dataDir:'Local data root',belongsTo:'Current folder',folderFiles:'Project files in folder',folderNote:'Folders in Alter Cut are virtual groupings stored in the index file; all project .json files live inside the projects directory below.',projNote:'This project is stored in the .json file below. Folder membership is recorded in the index file; media and exports stay under the local data root.',sectionNote:'Projects shown in this view are stored inside the projects directory; folder grouping is recorded in the index file.'},
 {title:'경로 정보',btn:'경로 정보 보기',copy:'복사',copied:'복사됨',copyFail:'복사 실패',projFile:'프로젝트 파일 (.json)',projectsDir:'프로젝트 디렉터리 (projects)',indexFile:'폴더 인덱스 파일',dataDir:'로컬 데이터 루트',belongsTo:'현재 폴더',folderFiles:'폴더 내 프로젝트 파일',folderNote:'Alter Cut의 폴더는 가상 분류 인덱스이며 실제 하위 폴더를 만들지 않습니다. 모든 .json 프로젝트는 아래 projects 디렉터리에 저장됩니다.',projNote:'이 프로젝트는 아래 .json 파일에 저장되며 폴더 분류는 인덱스 파일에 기록됩니다.',sectionNote:'이 보기의 프로젝트 파일은 모두 projects 디렉터리에 저장됩니다.'},
 {title:'パス情報',btn:'パス情報を表示',copy:'コピー',copied:'コピー済み',copyFail:'コピー失敗',projFile:'プロジェクトファイル (.json)',projectsDir:'プロジェクト保存先 (projects)',indexFile:'フォルダ索引ファイル',dataDir:'ローカルデータルート',belongsTo:'所属フォルダ',folderFiles:'フォルダ内のファイル',folderNote:'Alter Cut のフォルダは仮想分類のため、ディスク上にサブフォルダは作成されません。すべての .json は下の projects ディレクトリに保存されます。',projNote:'このプロジェクトは以下の .json ファイルに保存され、フォルダ所属は索引ファイルに記録されます。',sectionNote:'この一覧のプロジェクトはすべて projects ディレクトリに保存されています。'}
];
const joinDiskPath=(dir,name)=>!dir?name:`${dir}${dir.includes('\\')?'\\':'/'}${name}`;

export function ProjectsHub({
  onOpenFile,
  t,
  dark,
  onToggleTheme,
  media,
  projects,
  mediaCount,
  audioCount,
  onNewProject,
  onOpenProject,
  organize,lang=0,onLangChange=null,
  onOpenPacks,
  onQuickStart,
}) {
  const [previewId,setPreviewId]=useState(null);
  const [cacheStatus,setCacheStatus]=useState(null);
  const [cacheOpen,setCacheOpen]=useState(false);
  const [cacheBusy,setCacheBusy]=useState(false);
  const [prepState,setPrepState]=useState(null);
  const refreshCache=React.useCallback(()=>fetch('/api/cache/status').then(r=>r.ok?r.json():null).then(v=>{if(v)setCacheStatus(v)}).catch(()=>{}),[]);
  React.useEffect(()=>{refreshCache();let es;try{es=new EventSource('/api/events');es.addEventListener('cache-progress',ev=>{try{const d=JSON.parse(ev.data);setPrepState(d.phase==='ready'?null:d);if(d.phase==='ready')refreshCache();}catch{}});es.addEventListener('cache-slimmed',()=>refreshCache());}catch{}return()=>{try{es?.close();}catch{}}},[refreshCache]);
  const openWithCache=async(proj)=>{
    if(proj._isCachedLocally===false){
      setPrepState({projectId:proj.id,name:proj.p?.name||proj.id,phase:'checking',doneFiles:0,totalFiles:0,doneBytes:0,totalBytes:0,fileName:''});
      try{
        const r=await fetch(`/api/cache/prepare/${encodeURIComponent(proj.id)}`,{method:'POST'});
        if(!r.ok)throw Error('素材下載失敗');
        setPrepState(null);refreshCache();
      }catch(e){setPrepState(null);note(e.message||'素材下載失敗');return;}
    }
    onOpenProject(proj);
  };
  const runSlim=async(mode='idle')=>{setCacheBusy(true);try{const r=await fetch('/api/cache/slim',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode})});const j=await r.json();note(j.freedMb>0?`已釋放本機快取 ${j.freedMb} MB（NAS 正本完整保留）`:'目前沒有需要釋放的閒置快取');await refreshCache();}catch{note('釋放快取失敗');}finally{setCacheBusy(false);}};
  const setTtl=async(hours)=>{try{const r=await fetch('/api/cache/settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ttlHours:Number(hours)})});setCacheStatus(await r.json());}catch{}};
  const assets=React.useMemo(()=>new Map((media||[]).map(a=>[a.id,a])),[media]);
  const l=labels[lang]||labels[0], pl=pathLabels[lang]||pathLabels[0], [lib,setLib]=useState(null),[filter,choose]=useState('*'),[modal,show]=useState(null),[infoModal,setInfoModal]=useState(null),[copiedKey,setCopiedKey]=useState(''),[copyError,setCopyError]=useState(''),[value,edit]=useState(''),[message,note]=useState(''),[busy,work]=useState(false);
  React.useEffect(()=>{let active=true;const read=()=>fetch('/api/project-library').then(r=>{if(!r.ok)throw Error();return r.json()}).then(v=>{if(active)setLib(v)}).catch(()=>{if(active)note(T('未能讀取專案分類，請重新整理。'))});read();window.addEventListener('alter-library-changed',read);return()=>{active=false;window.removeEventListener('alter-library-changed',read)}},[]);
  const folders=lib?.folders||[],membership=lib?.membership||{},trash=lib?.trash||[],storage=lib?.storage||null,folder=folders.find(f=>f.id===filter),section=folder?.name||(filter==='#'?l[3]:filter===''?l[2]:l[1]);
  const selected=folder?folder.id:filter==='#'?'#':filter===''?'':'*';
  const cards=projects.filter(x=>selected==='*'||(membership[x.id]||'')===selected);
  const dialog=(op,id='',text='')=>{show({op,id});edit(text);note('')};
  const openInfo=target=>{if(!storage)return;setCopiedKey('');setCopyError('');setInfoModal(target);};
  const copyPath=async(key,text)=>{
    if(!text)return;
    setCopyError('');
    try{
      if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);}
      else{
        const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');
        ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();
        const ok=document.execCommand('copy');document.body.removeChild(ta);
        if(!ok)throw Error('copy');
      }
      setCopiedKey(key);
      window.setTimeout(()=>setCopiedKey(cur=>cur===key?'':cur),1600);
    }catch{setCopyError(pl.copyFail);}
  };
  const actionLabels={createFolder:l[4],renameFolder:l[5],deleteFolder:l[6],rename:l[7],move:l[8],trash:l[9],restore:l[10]};
  async function submit(ev){ev.preventDefault();if(!modal||busy)return;work(true);try{
    const result=await organize({...modal,...(modal.op==='move'?{folderId:value}:{name:value})});
    setLib(result.library);if(modal.op==='createFolder')choose(result.id);if(modal.op==='deleteFolder')choose('');show(null);note(l[19]);
  }catch(e){note(e.message)}finally{work(false)}}
  const create=size=>onNewProject(size,folder?.id||'').catch(e=>note(e.message));
  const infoDetails=React.useMemo(()=>{
    if(!infoModal||!storage)return null;
    if(infoModal.kind==='project'){
      const id=infoModal.proj.id;
      const folderId=membership[id]||'';
      const folderName=folders.find(f=>f.id===folderId)?.name||l[2];
      const filePath=joinDiskPath(storage.projectsDir,`${id}.json`);
      return {
        heading:infoModal.proj.p?.name||infoModal.proj.name||t('untitled'),
        badge:folderName,
        note:pl.projNote,
        rows:[
          {key:'proj',label:pl.projFile,value:filePath},
          {key:'lib',label:pl.indexFile,value:storage.libraryFile},
          {key:'root',label:pl.dataDir,value:storage.dataDir},
        ],
        files:[]
      };
    }
    const isCustom=infoModal.kind==='folder';
    const targetFolder=isCustom?infoModal.folder:null;
    const list=targetFolder?projects.filter(x=>membership[x.id]===targetFolder.id):cards;
    return {
      heading:targetFolder?targetFolder.name:infoModal.name,
      badge:`${list.length}`,
      note:isCustom?pl.folderNote:pl.sectionNote,
      rows:[
        {key:'dir',label:pl.projectsDir,value:storage.projectsDir},
        {key:'lib',label:pl.indexFile,value:storage.libraryFile},
        {key:'root',label:pl.dataDir,value:storage.dataDir},
      ],
      files:list.map(x=>`${x.id}.json`)
    };
  },[infoModal,storage,membership,folders,projects,cards,l,pl,t]);

  return (
    <div className="ac-projects-shell">
      <header className="ac-projects-topbar">
        <div className="ac-brand">
          <img src="/mark.svg" alt="" width="24" height="24" />
          <span className="ac-brand-name">Alter Cut</span>
          <UpdateNotice/>
        </div>
        <div className="ac-projects-topbar-right">
          <button type="button" className="ac-secondary-btn sm" onClick={() => onQuickStart?.('guide')}>
            <Icons.Sparkles size={14} />
            <span>{T('新手 3 步導覽')}</span>
          </button>
          <button type="button" className="ac-secondary-btn sm" onClick={onOpenFile}><Icons.Folder size={14}/><span>{T('開啟剪輯工程')}</span></button>
          <span className="ac-meta-chip">{say(lang, `${mediaCount} 片段 · ${audioCount} 音效`, `${mediaCount} clips · ${audioCount} SFX`, `${mediaCount} 클립 · ${audioCount} 효과음`, `${mediaCount} クリップ · ${audioCount} 効果音`)}</span>
          <a className="ac-secondary-btn sm" href={`/showcase?lang=${['zh','en','ko','ja'][lang]||'zh'}`} target="_blank" rel="noreferrer" style={{textDecoration:'none'}}>
            <Icons.Grid size={14} />
            <span>{say(lang, '效果展示館', 'Effects Showcase', '효과 쇼케이스', '効果ショーケース')}</span>
          </a>
          {cacheStatus && cacheStatus.storageMode !== 'disabled' && (
            <button type="button" className="ac-secondary-btn sm ac-cache-pill" onClick={()=>{setCacheOpen(v=>!v);refreshCache();}}>
              <span>{say(lang, `本機快取 ${cacheStatus.cachedMb >= 1024 ? cacheStatus.cachedGb + ' GB' : cacheStatus.cachedMb + ' MB'}`, `Cache ${cacheStatus.cachedMb >= 1024 ? cacheStatus.cachedGb + ' GB' : cacheStatus.cachedMb + ' MB'}`, `캐시 ${cacheStatus.cachedMb >= 1024 ? cacheStatus.cachedGb + ' GB' : cacheStatus.cachedMb + ' MB'}`, `キャッシュ ${cacheStatus.cachedMb >= 1024 ? cacheStatus.cachedGb + ' GB' : cacheStatus.cachedMb + ' MB'}`)}</span>
            </button>
          )}
          <button type="button" className="ac-secondary-btn sm" onClick={onOpenPacks}>
            <Icons.Folder size={14} />
            <span>{t('assetPacks')}</span>
          </button>
          <LanguageSwitcher lang={lang} onLangChange={onLangChange} />
          <button type="button" className="ac-icon-btn" onClick={onToggleTheme} aria-label={dark ? t('light') : t('dark')}>
            {dark ? <Icons.Sun size={15} /> : <Icons.Moon size={15} />}
          </button>
        </div>
      </header>

      <main className="ac-hub">
        <section className="ac-hub-hero">
          <div className="ac-hub-hero-copy">
            <h1>{l[0]}</h1>
            <p>{l[20]}</p>
          </div>
          <div className="ac-hub-create-row">
            <button type="button" className="ac-primary-btn" onClick={() => create('tall')}>
              <Icons.Plus size={15} />
              <span>{t('newReels')}</span>
            </button>
            <button type="button" className="ac-secondary-btn" onClick={() => onQuickStart?.('templates')}>
              <Icons.Grid size={15} />
              <span>{say(lang, '套用模板開剪', 'Start from template', '템플릿으로 시작', 'テンプレから作成')}</span>
            </button>
            <button type="button" className="ac-secondary-btn" onClick={() => create('wide')}>
              <Icons.Plus size={15} />
              <span>{t('newWide')}</span>
            </button>
            <button type="button" className="ac-secondary-btn" onClick={() => create('square')}>
              <Icons.Plus size={15} />
              <span>{t('newSquare')}</span>
            </button>
          </div>
        </section>

        <section className="ac-hub-quickstart" aria-label={T('新手快速開始')}>
          <button type="button" className="ac-qs-card" onClick={() => onQuickStart?.('deconstruct')}>
            <div className="ac-qs-visual" aria-hidden="true">
              <svg viewBox="0 0 180 48" fill="none">
                <rect x="6" y="7" width="52" height="34" rx="5" fill="var(--surface)" stroke="var(--line-strong)" />
                <path d="M27 19l10 5-10 5V19z" fill="var(--accent)" />
                <path d="M64 24h14m0 0l-4-4m4 4l-4 4" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="86" y="7" width="26" height="16" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
                <rect x="116" y="7" width="26" height="16" rx="3" fill="var(--surface)" stroke="var(--line-strong)" />
                <rect x="146" y="7" width="28" height="16" rx="3" fill="var(--surface)" stroke="var(--line-strong)" />
                <rect x="86" y="29" width="60" height="4" rx="2" fill="var(--line-strong)" />
                <rect x="86" y="37" width="40" height="4" rx="2" fill="var(--accent)" opacity="0.5" />
              </svg>
            </div>
            <div className="ac-qs-top">
              <strong>{T('解構影片')}</strong>
              <span className="ac-meta-chip">{T('最常用')}</span>
            </div>
            <span>{T('自動拆鏡頭＋逐字稿＋節奏結構')}</span>
          </button>
          <button type="button" className="ac-qs-card" onClick={() => onQuickStart?.('roughcut')}>
            <div className="ac-qs-visual" aria-hidden="true">
              <svg viewBox="0 0 180 48" fill="none">
                <rect x="8" y="13" width="38" height="14" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
                <path d="M14 20h4m4-4v8m4-6v4m4-7v10m4-5v2" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
                <rect x="52" y="13" width="30" height="14" rx="4" fill="var(--surface)" stroke="var(--line-strong)" strokeDasharray="3 2" />
                <path d="M62 16l10 8m0-8l-10 8" stroke="var(--muted)" strokeWidth="1.5" strokeLinecap="round" />
                <rect x="88" y="13" width="84" height="14" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
                <path d="M96 20h6m5-4v8m5-5v2m5-6v10m5-4v1m5-5v7m5-3v1m5-6v9m5-4v2m5-5v6" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
                <rect x="26" y="33" width="52" height="9" rx="4.5" fill="var(--surface)" stroke="var(--line-strong)" />
                <rect x="96" y="33" width="60" height="9" rx="4.5" fill="var(--accent)" opacity="0.2" stroke="var(--accent)" />
              </svg>
            </div>
            <div className="ac-qs-top">
              <strong>{T('口播快剪＋上字幕')}</strong>
              <span className="ac-meta-chip">{T('一鍵快剪')}</span>
            </div>
            <span>{T('自動剪靜音停頓並排好對白字幕')}</span>
          </button>
          <button type="button" className="ac-qs-card" onClick={() => onQuickStart?.('point-tell')}>
            <div className="ac-qs-visual" aria-hidden="true">
              <svg viewBox="0 0 180 48" fill="none">
                <rect x="10" y="6" width="86" height="36" rx="5" fill="var(--surface)" stroke="var(--line-strong)" />
                <rect x="22" y="13" width="38" height="22" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" strokeDasharray="3 2" />
                <circle cx="41" cy="24" r="5" stroke="var(--accent)" strokeWidth="1.5" />
                <path d="M41 16v3m0 10v3m-8-8h3m10 0h3" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M60 20c14 0 24 4 38 4" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="2 2" />
                <rect x="102" y="10" width="70" height="28" rx="6" fill="var(--surface)" stroke="var(--line-strong)" />
                <circle cx="113" cy="20" r="3" fill="var(--accent)" />
                <rect x="121" y="18" width="42" height="4" rx="2" fill="var(--line-strong)" />
                <rect x="111" y="28" width="46" height="4" rx="2" fill="var(--line-strong)" opacity="0.6" />
              </svg>
            </div>
            <div className="ac-qs-top">
              <strong>{T('畫面框選標註')}</strong>
              <span className="ac-meta-chip">{T('修改標註')}</span>
            </div>
            <span>{T('點擊舞台元件連同影格直接留修改筆記')}</span>
          </button>
        </section>

        <div className="ac-library-layout"><aside className="ac-folder-rail" aria-label={l[21]}>
          <h2>{l[21]}</h2>
          {[['*',l[1],projects.length],['',l[2],projects.filter(x=>!membership[x.id]).length]].map(([id,name,num])=><button key={'f'+id} type="button" aria-pressed={selected===id} className="ac-folder-filter" onClick={()=>{choose(id);note('')}}><span>{name}</span><small>{num}</small></button>)}
          {folders.map(f=><div key={'f'+f.id} className="ac-folder-filter-row"><button type="button" aria-pressed={selected===f.id} className="ac-folder-filter" onClick={()=>{choose(f.id);note('')}}><span>{f.name}</span><small>{projects.filter(x=>membership[x.id]===f.id).length}</small></button><button type="button" className="ac-info-icon-btn" disabled={!storage} aria-label={`${pl.btn}：${f.name}`} title={pl.btn} onClick={e=>{e.stopPropagation();openInfo({kind:'folder',folder:f});}}><Icons.Info size={13}/></button></div>)}
          <button type="button" aria-pressed={selected==='#'} className="ac-folder-filter" onClick={()=>{choose('#');note('')}}><span>{l[3]}</span><small>{trash.length}</small></button>
          <button type="button" className="ac-secondary-btn sm" disabled={!lib} onClick={()=>dialog('createFolder')}><Icons.Plus size={14}/>{l[4]}</button>
        </aside>
          <section className="ac-hub-section">
            <div className="ac-hub-head">
              <h2>{section}</h2><span className="ac-count-badge">{selected==='#'?trash.length:cards.length}</span>
              <button type="button" className="ac-icon-btn sm ac-path-info-btn" disabled={!storage} aria-label={`${pl.btn}：${section}`} title={pl.btn} onClick={()=>openInfo(folder?{kind:'folder',folder}:{kind:'section',id:selected,name:section})}><Icons.Info size={14}/></button>
              {folder&&<><button type="button" className="ac-secondary-btn sm" onClick={()=>dialog('renameFolder',folder.id,folder.name)}>{l[5]}</button><button type="button" className="ac-ghost-btn sm" onClick={()=>dialog('deleteFolder',folder.id)}>{l[6]}</button></>}
            </div>
            {!modal&&message&&<p role="status">{message}</p>}
            {selected==='#'&&trash.map(x=><div key={x.id} className="ac-trash-row"><strong>{x.name}</strong><div className="ac-proj-card-actions-end"><button type="button" className="ac-icon-btn sm ac-path-info-btn" disabled={!storage} aria-label={`${pl.btn}：${x.name}`} title={pl.btn} onClick={()=>openInfo({kind:'project',proj:{id:x.id,name:x.name,p:{name:x.name}}})}><Icons.Info size={14}/></button><button type="button" className="ac-secondary-btn sm" onClick={()=>dialog('restore',x.id)}>{l[10]}</button></div></div>)}
            {(selected==='#'?!trash.length:!cards.length)&&<p className="ac-library-empty">{l[16]}</p>}
            <div className="ac-proj-cards-grid">
              {selected!=='#'&&cards.map((proj) => {
                const rawDur = lengthOf(proj.p) / (proj.p.fps||FPS);
                const hasRealClips = (proj.p.clips?.length || 0) > 0;
                const dur = (hasRealClips && rawDur > 0.2 ? rawDur : Number(proj._durationSec || rawDur || 0)).toFixed(1);
                const aspect = proj.p.customCanvas?.join('×')||ratioNames[proj.p.size]||'9:16';
                const clipCount = (proj.p.clips?.length || 0) || Number(proj._clipCount || 0);
                const totalLayers = (proj.p.layers?.length || 0) || Number(proj._layerCount || 0);
                const fxCount = (proj.p.layers || []).length ? (proj.p.layers || []).filter((l) => l.kind !== 'sfx').length : totalLayers;
                const sfxCount = (proj.p.layers || []).filter((l) => l.kind === 'sfx').length;
                const isCached = proj._isCachedLocally !== false;
                const isColdStub = Boolean((proj._nasRemoteStub || !isCached) && !hasRealClips && Number(proj._durationSec || 0) <= 0);
                return (
                  <article key={proj.id} className="ac-proj-card is-clickable" data-project-id={proj.id}
                    onClick={e => { if (e.target.closest('button, input, select, a, label')) return; openWithCache(proj); }}
                    onPointerEnter={e=>{if(e.pointerType==='mouse')setPreviewId(proj.id)}}
                    onPointerLeave={()=>setPreviewId(null)}
                    onFocus={e=>{if(e.target.matches(':focus-visible'))setPreviewId(proj.id)}}
                    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPreviewId(null)}}
                    onKeyDown={e=>{if(e.key==='Escape')setPreviewId(null); else if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onOpenProject(proj);}}}>
                    <ProjectPreview projectId={proj.id} hasServerPreview={Boolean(proj._hasPreview)} isColdStub={isColdStub} isCloud={!isCached} lang={lang} p={proj.p} assets={assets} active={previewId===proj.id} onTapPreview={()=>setPreviewId(cur=>cur===proj.id?null:proj.id)}/>
                    <div className="ac-proj-card-top">
                      <span className="ac-starter-ratio">{aspect}</span>{cacheStatus?.storageMode!=='disabled'&&<span className={`ac-cache-tag ${isCached?'is-local':'is-cloud'}`}>{isCached?say(lang,'本機快取','Cached','로컬 캐시','キャッシュ'):say(lang,'雲端工程','Cloud','클라우드','クラウド')}</span>}
                      <span className="ac-meta-chip">{isColdStub ? say(lang, '點開同步', 'Open to sync', '열어 동기화', '開いて同期') : say(lang, `${dur}s · ${clipCount} 鏡 · ${fxCount} 層${sfxCount?` · ${sfxCount} 音`:''}`, `${dur}s · ${clipCount} clips · ${fxCount} layers${sfxCount?` · ${sfxCount} sfx`:''}`, `${dur}s · ${clipCount}컷 · ${fxCount}층${sfxCount?` · ${sfxCount}음`:''}`, `${dur}s · ${clipCount}カット · ${fxCount}層${sfxCount?` · ${sfxCount}音`:''}`)}</span>
                    </div>
                    <h3 className="ac-proj-card-title" title={proj.p.name}>{proj.p.name || t('untitled')}</h3>
                    {proj.p.text && !['3 秒吸睛短片剪接', 'Alter Cut'].includes(proj.p.text.trim()) && (
                      <p className="ac-proj-card-sub">{proj.p.text}</p>
                    )}
                    <div className="ac-proj-card-actions">
                      <button type="button" className="ac-primary-btn sm" onClick={(e) => { e.stopPropagation(); openWithCache(proj); }}>
                        <Icons.Play size={13} />
                        <span>{t('open')}</span>
                      </button>
                      <div className="ac-proj-card-actions-end">
                        <button type="button" className="ac-icon-btn sm ac-path-info-btn" disabled={!storage} aria-label={`${pl.btn}：${proj.p.name||t('untitled')}`} title={pl.btn} onClick={e=>{e.stopPropagation();openInfo({kind:'project',proj});}}>
                          <Icons.Info size={14} />
                        </button>
                        <button type="button" className="ac-secondary-btn sm" disabled={!lib} onClick={(e)=>{e.stopPropagation();dialog('manage',proj.id,proj.p.name);}}>{l[17]}</button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
        {modal&&<ModalDialog title={actionLabels[modal.op]||l[17]} close={()=>{if(!busy)show(null)}}>
          {modal.op==='manage'?<div className="ac-organize-actions"><strong>{value}</strong><button onClick={()=>dialog('rename',modal.id,value)}>{l[7]}</button><button onClick={()=>dialog('move',modal.id,membership[modal.id]||'')}>{l[8]}</button><button onClick={()=>dialog('trash',modal.id)}>{l[9]}</button></div>:
          <form className="ac-organize-actions" onSubmit={submit}>
            {['createFolder','renameFolder','rename'].includes(modal.op)&&<label>{l[11]}<input autoFocus className="ac-text-input" value={value} maxLength={modal.op==='rename'?100:80} onChange={ev=>edit(ev.target.value)} /></label>}
            {modal.op==='move'&&<label>{l[8]}<Select ariaLabel={l[8]} value={value} onChange={ev=>edit(ev.target.value)}><option value="">{l[2]}</option>{folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</Select></label>}
            {modal.op==='trash'&&<p>{projects.find(x=>x.id===modal.id)?.p.name} — {l[15]}</p>}
            {modal.op==='restore'&&<p>{trash.find(x=>x.id===modal.id)?.name}</p>}
            {modal.op==='deleteFolder'&&<p>{folder?.name} — {l[14]}</p>}
            {message&&<p role="alert">{message}</p>}<div><button type="button" className="ac-secondary-btn sm" disabled={busy} onClick={()=>show(null)}>{l[12]}</button> <button className="ac-primary-btn sm" disabled={busy||(['createFolder','renameFolder','rename'].includes(modal.op)&&!value.trim())}>{busy?l[18]:l[13]}</button></div>
          </form>}</ModalDialog>}
        {infoDetails&&<ModalDialog title={pl.title} close={()=>setInfoModal(null)}>
          <div className="ac-path-info-body">
            <div className="ac-path-info-head">
              <strong>{infoDetails.heading}</strong>
              <span className="ac-count-badge">{infoDetails.badge}</span>
            </div>
            <p className="ac-path-note">{infoDetails.note}</p>
            {infoDetails.rows.map(row=>(
              <div key={row.key} className="ac-path-row">
                <div className="ac-path-row-head">
                  <span className="ac-path-label">{row.label}</span>
                  <button type="button" className="ac-path-copy-btn" onClick={()=>copyPath(row.key,row.value)}>
                    {copiedKey===row.key?<Icons.Check size={13}/>:<Icons.Copy size={13}/>}
                    <span>{copiedKey===row.key?pl.copied:pl.copy}</span>
                  </button>
                </div>
                <code className="ac-path-value">{row.value}</code>
              </div>
            ))}
            {infoDetails.files.length>0&&(
              <div className="ac-path-row">
                <div className="ac-path-row-head">
                  <span className="ac-path-label">{pl.folderFiles}</span>
                  <span className="ac-meta-chip">{infoDetails.files.length}</span>
                </div>
                <div className="ac-path-files">
                  {infoDetails.files.slice(0,8).map(fn=><span key={fn} className="ac-path-file-chip">{fn}</span>)}
                  {infoDetails.files.length>8&&<span className="ac-path-file-chip">+{infoDetails.files.length-8}</span>}
                </div>
              </div>
            )}
            {copyError&&<p role="alert" className="ac-path-note">{copyError}</p>}
          </div>
        </ModalDialog>}
      </main>
      {cacheOpen && cacheStatus && (
        <div className="ac-cache-popover" role="dialog" aria-label="本機快取與自動瘦身設定">
          <div className="ac-cache-pop-head">
            <strong>本機 SSD 快取與自動瘦身</strong>
            <button type="button" className="ac-icon-btn sm" aria-label="關閉" onClick={()=>setCacheOpen(false)}>×</button>
          </div>
          <p className="ac-cache-pop-desc">
            目前本機快取 <strong>{cacheStatus.cachedMb >= 1024 ? `${cacheStatus.cachedGb} GB` : `${cacheStatus.cachedMb} MB`}</strong>（上限 {cacheStatus.maxGb} GB）。所有工程正本永遠保存在 NAS，閒置素材自動騰空。
          </p>
          <label className="ac-cache-pop-row">
            <span>自動瘦身週期</span>
            <select value={cacheStatus.ttlHours} onChange={e=>setTtl(e.target.value)}>
              <option value={24}>24 小時未開自動清理</option>
              <option value={72}>3 日未開自動清理</option>
              <option value={168}>7 日未開自動清理</option>
            </select>
          </label>
          <div className="ac-cache-pop-actions">
            <button type="button" className="ac-secondary-btn sm" disabled={cacheBusy} onClick={()=>runSlim('idle')}>{cacheBusy?'清理中…':'立即清理閒置快取'}</button>
            <button type="button" className="ac-ghost-btn sm" disabled={cacheBusy} onClick={()=>runSlim('all-except-active')}>只留使用中工程</button>
          </div>
          {Array.isArray(cacheStatus.recentEvictions) && cacheStatus.recentEvictions.length > 0 && (
            <div className="ac-cache-log">
              <div className="ac-cache-log-title">最近自動騰空紀錄</div>
              {cacheStatus.recentEvictions.slice(0, 3).map((ev, i) => (
                <div key={i} className="ac-cache-log-item">
                  <span>{new Date(ev.at).toLocaleString('zh-Hant', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' })}</span>
                  <strong>釋放 {ev.freedMb} MB</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {prepState && (
        <div className="ac-cache-prep-backdrop" role="dialog" aria-live="polite" aria-label="正在下載工程素材">
          <div className="ac-cache-prep-card">
            <strong>{prepState.phase === 'checking' ? '正在核對 NAS 素材…' : '正在從 NAS 下載工程素材'}</strong>
            <div className="ac-cache-prep-sub">{prepState.fileName || prepState.name || prepState.projectId}</div>
            <div className="ac-cache-prep-bar">
              <div style={{ width: `${prepState.totalBytes > 0 ? Math.min(100, Math.round((prepState.doneBytes / prepState.totalBytes) * 100)) : 20}%` }} />
            </div>
            <div className="ac-cache-prep-meta">
              <span>{prepState.totalFiles > 0 ? `${prepState.doneFiles} / ${prepState.totalFiles} 個檔案` : '準備中…'}</span>
              <span>{prepState.totalBytes > 0 ? `${(prepState.doneBytes/1048576).toFixed(1)} / ${(prepState.totalBytes/1048576).toFixed(1)} MB` : ''}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
