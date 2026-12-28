// 擁有人版：成個庫。搜尋、歸組同編輯器用同一份資料，數字永遠對得返。
import { L, $, esc, icon, state, header, bindHeader, weekSection, lightbox, wake, media, dates } from './view.mjs';
import { buildEntries, searchAll, GROUPS } from '../search-index.mjs';
import { igFilters } from '../presets-taxonomy.mjs';
import { familyName, familyFirst, effectFamily, visualGroup } from '../collections.mjs';
import { fontMeta } from '../creative-fonts.mjs';
import { isV7, isFromPack, V7_USES } from '../v7/index.mjs';
import { released, weekOf, weekDates, releaseOf, isUpcoming, packOf, RELEASES, PACKS } from '../releases.mjs';
import { seededShuffle } from '../ui/featured-pool.mjs';
import { registerEffects } from '../effect-registry.mjs';
import { T, setUiLang } from '../ui/tr.mjs';

const get = (u, d) => fetch(u).then((r) => (r.ok ? r.json() : d)).catch(() => d), LQ = ['', '?lang=en', '?lang=ko', '?lang=ja'];
for (const p of (await get('/api/effect-packs', { packs: [] })).packs) try { registerEffects((await import(`/effect-packs/${p.key}.mjs`)).default); } catch {}
const [catalog, audio, st, pk, br, ownerPdfRes] = await Promise.all([get('/catalog.json', []), get('/api/audio/catalog', {}), get('/api/stickers/catalog', {}), get('/api/extra-packs', {}), get('/api/broll/catalog?limit=300', {}), get('/api/owner-catalogs', { items: [] })]);
const OWNER_PDFS = ownerPdfRes?.items || [];
const css = new Map(igFilters.map((f) => [f.id, f.css])), PAGE = 48; let entries, kind = 'effect', use = '', term = '', shown = PAGE;
const KINDS = { ...GROUPS, font: ['字體', 'Fonts', '글꼴', 'フォント'], broll: ['空鏡', 'B-roll', 'B-roll', 'Bロール'] }; delete KINDS.feature;

const copyText = (text) => {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.append(ta); ta.select();
  try { document.execCommand('copy'); } finally { ta.remove(); }
  return Promise.resolve();
};

const cardOf = (list) => {
  const e = list[0], fam = e.group === 'effect' ? e.family : '', id = e.add?.presetId || e.look?.filter || e.look?.transition || e.id, v = LQ[state.lang];
  return { e, list, id, title: (list.length > 1 && familyName(fam, state.lang)) || e.title, use: e.group === 'effect' ? (isV7(id) ? V7_USES[e.useKey]?.[state.lang] : '') : e.sub || '', styles: list.length, poster: e.image || (e.thumb ? `/card-preview/${e.thumb}.jpg${v}` : e.extra?.hasPoster ? `/extra/${e.extra.id}/poster` : ''), video: e.video || (e.group === 'effect' && e.thumb ? `/card-preview/${e.thumb}.mp4${v}` : e.group === 'transition' ? `/card-preview/${e.thumb}.mp4` : e.extra?.hasPreview ? `/extra/${e.extra.id}/preview` : ''), play: e.play, font: e.font, when: releaseOf(id), soon: isUpcoming(id) };
};
function cluster(list) { const m = new Map(); for (const e of list) { const k = e.family || e.id; if (!m.has(k)) m.set(k, []); m.get(k).push(e); } return [...m].map(([k, l]) => { const i = term ? 0 : l.findIndex((x) => x.add?.presetId === familyFirst(k)); return cardOf(i > 0 ? [l[i], ...l.filter((_, j) => j !== i)] : l); }); }
function build() {
  setUiLang(state.lang);
  entries = buildEntries({ lang: state.lang, catalog, audio: audio.items || [], stickers: [...(st.stickers || []), ...(st.gifs || [])], packs: pk.packs || [] }).filter((e) => e.group !== 'feature');
  for (const e of entries) if (e.group === 'effect') { const id = e.add.presetId; e.use = visualGroup(id, e.add.kind); e.family ||= effectFamily(id); e.useKey = Object.keys(V7_USES).find((k) => V7_USES[k][0] === e.use); } else if (e.group === 'sticker') e.video = [...(st.stickers || []), ...(st.gifs || [])].find((s) => `st-${s.id}` === e.id)?.previewUrl;
  for (const f of fontMeta) entries.push({ id: `font-${f.id}`, group: 'font', title: f.labels?.[state.lang] || f.label, font: f });
  for (const b of br.items || []) entries.push({ id: b.id, group: 'broll', title: state.lang ? b.nameEn : b.nameZh, sub: `${b.aspect}`, image: b.thumbUrl, video: b.previewUrl });
}
const list = () => { if (term) { const g = searchAll(entries.filter((e) => !['font', 'broll'].includes(e.group)), term); return g.filter((x) => !kind || x.id === kind).flatMap((x) => (x.id === 'effect' ? cluster(x.items) : x.items.map((e) => cardOf([e])))); } const all = entries.filter((e) => e.group === kind && (!use || e.use === use)); return kind === 'effect' ? cluster(all) : all.map((e) => cardOf([e])); };
const sample = () => L('週末散步', 'Weekend', '주말 산책', '週末さんぽ');
const loadFont = (f) => { const n = `S_${f.id}`; if (![...document.fonts].some((x) => x.family === n)) { const x = new FontFace(n, `url(/type/${f.file})`); document.fonts.add(x); x.load().catch(() => {}); } return n; };

const idChip = (id) => `<button type="button" class="id-chip" data-copy-id="${esc(id)}" title="${L('點擊複製代號', 'Click to copy ID', 'ID 복사', 'ID をコピー')}" aria-label="${L('複製代號', 'Copy ID', 'ID 복사', 'ID をコピー')} ${esc(id)}"><code>${esc(id)}</code></button>`;

const cell = (x, i) => (x.play
  ? `<div class="sound"><button type="button" class="icon" data-hear="${esc(x.play)}" aria-label="${L('試聽', 'Preview', '미리 듣기', '試聴')} ${esc(x.title)}">${icon('play', 16)}</button><span class="sound-info"><b>${esc(x.title)}</b><small>${esc(x.e.sub || '')}</small>${idChip(x.id)}</span></div>`
  : `<article class="card${x.font ? ' is-font' : ''}"><button type="button" class="card-hit" data-i="${i}">${x.font ? `<span class="pic type" data-font="${x.font.id}">${sample()}</span>` : media({ ...x, ratio: x.e.group === 'sticker' ? '1/1' : x.e.group === 'broll' && x.e.sub !== '9:16' ? '16/9' : '' })}<span class="card-meta">${x.soon ? `<em class="tag">${x.when ? esc(dates(weekDates(x.when)).split(' – ')[0]) : packOf(x.id)?.names[state.lang] || L('未排期', 'Unscheduled', '미정', '未定')}</em>` : ''}</span><span class="name"><b>${esc(x.title)}</b>${x.styles > 1 ? `<small>${L(`${x.styles} 款`, `${x.styles} styles`, `${x.styles}종`, `${x.styles} 種`)}</small>` : x.use ? `<small>${esc(x.use)}</small>` : ''}</span></button><div class="card-foot">${idChip(x.id)}</div></article>`);

const compare = (x) => { const c = x.e.group === 'filter' && css.get(x.id); return c ? `<div class="cmp" style="--at:50%"><img src="/showcase-media/own-scene-03.jpg" alt=""><img class="after" src="/showcase-media/own-scene-03.jpg" alt="" style="filter:${esc(c)}"><i></i><input type="range" min="0" max="100" value="50" aria-label="${L('拖動比較', 'Drag to compare', '드래그하여 비교', 'ドラッグで比較')}"></div>` : ''; };
const side = (x) => `<dl><dt>${L('代號', 'Code', '코드', 'コード')}</dt><dd><button type="button" class="id-chip" data-copy-id="${esc(x.id)}"><code>${esc(x.id)}</code></button></dd>${x.when ? `<dt>${L('推出', 'Release', '출시', '公開')}</dt><dd>${esc(dates(weekDates(x.when)))}</dd>` : ''}</dl><button type="button" class="btn ghost" data-copy>${icon('copy', 15)} ${L('複製給 AI', 'Copy for AI', 'AI용 복사', 'AI 用にコピー')}</button>${x.styles > 1 ? `<h3>${L('款式', 'Styles', '스타일', 'スタイル')}</h3><div class="styles">${x.list.map((e, i) => `<button type="button" data-style="${i}" class="${e === x.e ? 'on' : ''}" aria-pressed="${e === x.e}"><img loading="lazy" src="/card-preview/${esc(e.thumb)}.jpg${LQ[state.lang]}" alt=""><span>${esc(e.title.split(/・| · /)[0])}</span></button>`).join('')}</div>` : ''}`;

function flashCopied(btn, original) {
  btn.classList.add('copied');
  const code = btn.querySelector('code');
  if (code) code.textContent = L('已複製', 'Copied', '복사됨', 'コピー済');
  clearTimeout(btn._t);
  btn._t = setTimeout(() => { btn.classList.remove('copied'); if (code) code.textContent = original; }, 1200);
}

function bindBox(x, d, swap) {
  const r = $('.cmp input', d); if (r) r.oninput = () => r.parentNode.style.setProperty('--at', `${r.value}%`);
  $('[data-copy]', d).onclick = (ev) => { copyText(L(`請用 Alter Cut 加入「${x.title}」（${x.id}）。`, `In Alter Cut, add “${x.title}” (${x.id}).`, `Alter Cut에서 ‘${x.title}’(${x.id})을 추가해 주세요.`, `Alter Cut で「${x.title}」（${x.id}）を追加してください。`)).then(() => { ev.target.closest('button').lastChild.textContent = ` ${L('已複製', 'Copied', '복사됨', 'コピーしました')}`; }).catch(() => {}); };
  const idBtn = $('[data-copy-id]', d);
  if (idBtn) idBtn.onclick = () => { const id = idBtn.dataset.copyId; copyText(id).then(() => flashCopied(idBtn, id)).catch(() => {}); };
  for (const b of d.querySelectorAll('[data-style]')) b.onclick = () => { const e = x.list[Number(b.dataset.style)], y = cardOf([e]); swap({ ...y, title: x.title, use: e.title, list: x.list, styles: x.styles }); };
}
const openBox = (l, i) => lightbox(l.map((x) => ({ ...x, html: compare(x) })), i, { side, bind: bindBox });

function openOwnerPdfModal() {
  const d = document.createElement('dialog');
  d.className = 'pdf-dlg';
  d.setAttribute('aria-label', L('擁有人完整 PDF 目錄', 'Owner Complete PDF Vault', '소유자 전체 PDF 목록', 'オーナー専用 PDF カタログ'));
  d.innerHTML = `<div class="pdf-dlg-head"><div><p class="pdf-kicker">OWNER PRIVATE VAULT</p><h2>${L('擁有人完整效果與素材包 PDF 目錄', 'Owner Complete PDF Vault', '소유자 전체 효과·팩 PDF', 'オーナー専用効果・パック PDF')}</h2><p class="pdf-sub">${L('僅於本機擁有人版本提供，嚴禁公開上載。', 'Served locally on the owner instance only. Never published.', '로컬 소유자 인스턴스 전용입니다.', 'ローカルのオーナー版でのみ提供されます。')}</p></div><button type="button" class="icon pdf-x" aria-label="${L('關閉', 'Close', '닫기', '閉じる')}">${icon('x')}</button></div>
    <ul class="pdf-list">${OWNER_PDFS.map((p) => `<li><a href="/owner-catalogs/${esc(p.file)}" target="_blank" rel="noopener"><span><b>${esc(state.lang === 0 ? p.zh : p.en)}</b><code>${esc(p.file)}</code></span><span class="pdf-open">${L('開啟 PDF', 'Open PDF', 'PDF 열기', 'PDF を開く')}</span></a></li>`).join('')}</ul>`;
  document.body.append(d);
  $('.pdf-x', d).onclick = () => d.close();
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
}

function grid(more = false) {
  const l = list(), box = $('#grid'), part = l.slice(more ? shown - PAGE : 0, shown); if (!more) box.innerHTML = '';
  box.className = kind === 'sfx' || kind === 'music' ? 'sounds' : `grid${kind === 'broll' ? ' wide' : ''}`; box.insertAdjacentHTML('beforeend', part.map((x, i) => cell(x, i + (more ? shown - PAGE : 0))).join(''));
  $('#count').textContent = l.length ? L(`已顯示 ${Math.min(shown, l.length)}／共 ${l.length}`, `${Math.min(shown, l.length)} of ${l.length}`, `${l.length}개 중 ${Math.min(shown, l.length)}개`, `${l.length} 件中 ${Math.min(shown, l.length)} 件`) : L('找不到，請換一個說法。', 'Nothing found. Try another word.', '결과가 없습니다. 다른 말로 검색해 보세요.', '見つかりません。別の言葉でお試しください。');
  $('#more').hidden = shown >= l.length;
  box.onclick = (e) => {
    const cp = e.target.closest('[data-copy-id]');
    if (cp) { e.stopPropagation(); const id = cp.dataset.copyId; copyText(id).then(() => flashCopied(cp, id)).catch(() => {}); return; }
    const c = e.target.closest('[data-i]'), h = e.target.closest('[data-hear]');
    if (c) openBox(l, Number(c.dataset.i));
    if (h) hear(h);
  };
  wake(box);
  for (const s of box.querySelectorAll('[data-font]:not([data-w])')) { s.dataset.w = 1; fonts.observe(s); }
  for (const im of box.querySelectorAll('.pic img')) im.onerror = () => { im.replaceWith(Object.assign(document.createElement('i'), { className: 'blank', textContent: im.closest('.card')?.querySelector('b')?.textContent || '' })); };
}
const fonts = new IntersectionObserver((v) => { for (const e of v) if (e.isIntersecting) { fonts.unobserve(e.target); e.target.style.fontFamily = `"${loadFont(fontMeta.find((f) => f.id === e.target.dataset.font))}", sans-serif`; } }, { rootMargin: '200px' });
let sound; const hear = (b) => { const same = sound?.b === b; sound?.a.pause(); sound?.b.classList.remove('on'); sound = null; if (same) return; const a = new Audio(b.dataset.hear); sound = { a, b }; b.classList.add('on'); a.onended = a.onerror = () => { b.classList.remove('on'); }; a.play().catch(() => b.classList.remove('on')); };
function filters() {
  const n = {}; if (term) for (const g of searchAll(entries, term)) n[g.id] = g.id === 'effect' ? cluster(g.items).length : g.total; else for (const e of entries) n[e.group] = (n[e.group] || 0) + 1; if (!term) n.effect = cluster(entries.filter((e) => e.group === 'effect')).length;
  if (term && kind && !n[kind]) kind = Object.keys(KINDS).find((k) => n[k]) || kind;
  $('#kinds').innerHTML = Object.entries(KINDS).filter(([k]) => n[k]).map(([k, v]) => `<button type="button" role="tab" data-kind="${k}" aria-selected="${k === kind}">${esc(v[state.lang])}<i>${n[k]}</i></button>`).join('');
  const uses = kind === 'effect' && !term ? [...new Set(entries.filter((e) => e.group === 'effect').map((e) => e.use))] : [], order = Object.values(V7_USES).map((u) => u[0]); uses.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
  $('#uses').innerHTML = uses.length ? ['', ...uses].map((u) => `<button type="button" data-use="${esc(u)}" aria-pressed="${u === use}">${u ? esc(Object.values(V7_USES).find((x) => x[0] === u)?.[state.lang] || USE[u]?.[state.lang - 1] || T(u)) : L('全部', 'All', '전체', 'すべて')}</button>`).join('') : ''; $('#uses').hidden = !uses.length;
}
const USE = { 數據圖表: ['Charts', '차트', 'グラフ'], 圖解與教學: ['Explainers', '설명·교육', '図解・解説'], 介面與互動: ['Interface', '화면·소통', '画面・やり取り'], 人物與景深: ['People and depth', '인물·깊이', '人物と奥行き'], 標題與字幕: ['Titles', '제목·자막', 'タイトル・字幕'], 調色與濾鏡: ['Colour', '색감', '色味'], 拼貼與分屏: ['Collage', '콜라주·분할', 'コラージュ・分割'], 剪接轉場: ['Transitions', '전환', '切り替え'], 文字動效: ['Moving text', '움직이는 글자', '動く文字'], 電影運鏡: ['Camera moves', '카메라 움직임', 'カメラの動き'], 去背人像: ['Cut-outs', '누끼 인물', '切り抜き人物'], 光影與質感: ['Light', '빛·질감', '光と質感'] };
const syncFade = (el) => { if (!el) return; el.classList.toggle('has-more-right', el.scrollWidth - el.clientWidth - el.scrollLeft > 4); };
const refresh = () => { shown = PAGE; filters(); grid(); requestAnimationFrame(() => { syncFade($('#kinds')); syncFade($('#uses')); }); };
const headerSize = new ResizeObserver(([entry]) => {
  const height = `${entry.target.offsetHeight}px`;
  $('.bar').style.top = height;
  document.documentElement.style.scrollPaddingTop = height;
});
function draw() {
  build();
  const past = released(), now = past.at(-1), next = RELEASES.find((r) => r.week > weekOf()), byId = new Map(entries.filter((e) => e.group === 'effect').map((e) => [e.add.presetId, e]));
  let hero;
  if (now) {
    hero = now.ids.map((id) => byId.get(id)).filter(Boolean).map((e) => cardOf([e]));
  } else {
    const claimed = seededShuffle(entries.filter((e) => e.group === 'effect' && isFromPack(e.add.presetId)), 'sc-claimed');
    const v7Pool = seededShuffle(entries.filter((e) => e.group === 'effect' && isV7(e.add.presetId) && !isFromPack(e.add.presetId)), 'sc-v7');
    hero = [...claimed, ...v7Pool].slice(0, 3).map((e) => cardOf([e]));
  }
  document.title = `Alter Cut · ${L('展示館', 'Showcase', '쇼케이스', 'ショーケース')}`;
  const heroHtml = hero.length ? weekSection({
    title: now
      ? L('本週三款<br>新效果', 'Three new <br>effects', '이번 주 <br>새 효과 세 가지', '今週の<br>新しい効果')
      : L('精選畫布<br>直改效果', 'Featured <br>canvas effects', '추천 캔버스<br>직접 편집 효과', '注目のキャンバス<br>直接編集効果'),
    range: now
      ? dates(weekDates(now.week))
      : L('Alter Cut Studio · 畫布直接改字改色', 'Alter Cut Studio · Edit directly on canvas', 'Alter Cut Studio · 캔버스 직접 편집', 'Alter Cut Studio · キャンバス直接編集'),
    items: hero,
    note: now && next ? L(`下星期：${next.ids.map((id) => byId.get(id)?.title).filter(Boolean).join('、')}`, `Next week: ${next.ids.map((id) => byId.get(id)?.title).filter(Boolean).join(', ')}`, `다음 주: ${next.ids.map((id) => byId.get(id)?.title).filter(Boolean).join(', ')}`, `来週：${next.ids.map((id) => byId.get(id)?.title).filter(Boolean).join('、')}`) : '',
    footer: OWNER_PDFS.length ? `<button type="button" class="btn ghost" id="owner-pdfs-hero">${L('完整 PDF 目錄', 'Complete PDF Vault', '전체 PDF 목록', 'PDF カタログ一覧')}</button>` : '',
  }) : '';
  const actions = `${OWNER_PDFS.length ? `<button type="button" class="btn ghost" id="owner-pdfs-top"><span class="long">${L('PDF 目錄', 'PDF Vault', 'PDF', 'PDF')}</span><span class="short">PDF</span></button>` : ''}<a class="btn" href="/" aria-label="${L('打開工作台', 'Open Studio', '스튜디오 열기', 'スタジオを開く')}"><span class="long">${L('打開工作台', 'Open Studio', '스튜디오 열기', 'スタジオを開く')}</span><span class="short">${L('工作台', 'Studio', '편집', '編集')}</span></a>`;
  const publicUrl = `https://alter-cut-scenes.egow.workers.dev/${['zh-hant/', '', 'ko/', 'ja/'][state.lang]}showcase`;
  $('#app').innerHTML = `${header({ search: true, action: actions })}<main>
    <nav style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 4vw;border-bottom:1px solid var(--line)">
      <strong style="margin-right:auto">${L('私人素材庫','Private library','비공개 라이브러리','非公開ライブラリ')}</strong>
      <button type="button" class="btn ghost" style="min-height:44px" id="all-assets">${L('全部素材','All assets','전체 소재','すべての素材')}</button>
      <a class="btn" style="min-height:44px" href="${publicUrl}" target="_blank" rel="noopener noreferrer">${L('查看公開版','Public view','공개 보기','公開版を見る')}</a>
    </nav>
    <section style="padding:16px 4vw;display:grid;gap:12px">
      <h2 style="font-size:20px">${L('按素材包瀏覽','Browse by pack','팩별 보기','パックから探す')}</h2>
      <div id="pack-pick" style="display:flex;gap:8px;flex-wrap:wrap"></div>
      <div class="grid" id="pack-results"></div>
      <details id="dispatch"><summary style="cursor:pointer;padding:13px 0">${L('待發放與自動化報告','Release queue & status','배포 대기 및 상태','配信予定と稼働状況')}</summary>
        <div id="dispatch-report" style="overflow-wrap:anywhere"></div>
      </details>
    </section>${heroHtml}
    <section class="lib" id="lib"><div class="bar"><div id="kinds" role="tablist"></div><div id="uses"></div></div><div id="grid"></div><p id="count" role="status"></p><button type="button" class="btn ghost" id="more">${L('顯示更多', 'Show more', '더 보기', 'もっと見る')}</button></section></main>`;
  bindHeader(draw);
  const groups=[...PACKS,...RELEASES.map((x,i)=>({...x,names:[`第 ${i+1} 期`,`Issue ${i+1}`,`${i+1}호`,`第${i+1}回`]}))];
  const choose=(group)=>{
    const selected=group.ids.map(id=>byId.get(id)).filter(Boolean).map(e=>cardOf([e]));
    const box=$('#pack-results');
    box.innerHTML=selected.map(cell).join('');
    box.onclick=e=>{const b=e.target.closest('[data-i]'),cp=e.target.closest('[data-copy-id]');if(b)openBox(selected,Number(b.dataset.i));if(cp)copyText(cp.dataset.copyId).then(()=>flashCopied(cp,cp.innerHTML))};
    wake(box);
  };
  for(const group of groups){
    const b=document.createElement('button');
    b.className='btn ghost';b.style.minHeight='44px';b.textContent=group.names[state.lang]+' · '+group.ids.length;
    b.onclick=()=>{for(const el of $('#pack-pick').children){el.classList.toggle('ghost',el!==b);el.setAttribute('aria-pressed',String(el===b))}choose(group)};
    $('#pack-pick').append(b);
  }
  const target=$('#dispatch-report');
  get('/assets/dispatch-status.json',null).then(s=>{
    const fmt=t=>new Date(t).toLocaleString('zh-TW',{timeZone:'Asia/Hong_Kong',hour12:false});
    const title=!s?L('無法讀取發放紀錄','Report unavailable','기록 없음','記録なし'):
      s.state==='legacy_tree_hold'?L('已暫停：舊倉庫仍有多期內容','Paused: legacy releases remain','중단: 기존 배포 기록','停止：旧データあり'):s.state;
    target.innerHTML=`<p>${esc(title)} · ${s?esc(fmt(s.checked))+' HKT':''}</p>`+(s?.queue||[]).map(x=>`<p style="padding:10px 0;border-bottom:1px solid var(--line)">#${x.issue} · ${esc(fmt(x.date))} HKT<br>${x.ids.map(id=>esc(byId.get(id)?.title||id)).join(' · ')}<br><small>${esc('alter-cut-member-update-'+String(x.issue).padStart(2,'0')+'.acpack')}</small></p>`).join('');
  });
  headerSize.disconnect();
  headerSize.observe($('.top'));
  $('#all-assets').onclick = () => $('#lib').scrollIntoView({block:'start'});
  $('.logo').onclick = event => {event.preventDefault(); window.scrollTo(0,0);};
  for (const id of ['#owner-pdfs-top', '#owner-pdfs-hero']) { const el = $(id); if (el) el.onclick = openOwnerPdfModal; }
  for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => openBox(hero, Number(b.dataset.open)); wake($('.week'));
  $('#q').value = term; let t; $('#q').oninput = (e) => { clearTimeout(t); t = setTimeout(() => { const was = term; term = e.target.value.trim(); use = ''; refresh(); if (term && !was) $('#lib').scrollIntoView({ block: 'start' }); }, 180); };
  $('#kinds').onclick = (e) => { const b = e.target.closest('[data-kind]'); if (b) { kind = b.dataset.kind; use = ''; refresh(); } }; $('#uses').onclick = (e) => { const b = e.target.closest('[data-use]'); if (b) { use = b.dataset.use; refresh(); } };
  for (const id of ['#kinds', '#uses']) { const el = $(id); if (el) el.addEventListener('scroll', () => syncFade(el), { passive: true }); }
  window.addEventListener('resize', () => { syncFade($('#kinds')); syncFade($('#uses')); }, { passive: true });
  $('#more').onclick = () => { shown += PAGE; grid(true); }; new IntersectionObserver((v) => { if (v[0].isIntersecting && !$('#more').hidden) $('#more').click(); }, { rootMargin: '500px' }).observe($('#more')); refresh();
}
draw();
