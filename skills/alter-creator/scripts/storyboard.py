"""Print an event ledger as a self-contained, source-frame storyboard.

JSON keys: title, coverage (what was reviewed), summary, notes (list), duration
(seconds), events and speech. Each event: chapter, start, end, frames (1–2
source times in seconds), title, composition, motion, edit, screen, sound,
purpose. Each speech cue: start, end, role (旁白/對白/不明), who, text, basis.
Pass an empty speech list only if coverage explains the absence. Boundaries
are editorial selections, never inferred from a timer by this renderer.
"""
import argparse
import base64
from html import escape
import json
from pathlib import Path
import shutil
import subprocess
import tempfile


def clock(s):
    m, t = divmod(round(s * 100), 6000)
    return f"{m:02}:{t // 100:02}.{t % 100:02}"


def text(v):
    if not isinstance(v, str) or not v.strip():
        raise ValueError("Missing editorial text")
    return escape(v.strip())


def validate(data, duration):
    events, cues = data["events"], data["speech"]
    if not events or abs(data["duration"] - duration) > 0.08:
        raise ValueError("Empty ledger or wrong source duration")
    last = 0.0
    for row in events:
        a, b = row["start"], row["end"]
        if abs(a - last) > 0.011 or not 0 <= a < b <= duration + 0.05:
            raise ValueError(f"Gap, overlap or invalid event at {a}")
        if not (1 <= len(row["frames"]) <= 2 and all(a <= f < b for f in row["frames"])):
            raise ValueError(f"Frame outside event at {a}")
        for k in ("chapter", "title", "composition", "motion", "edit", "screen", "sound", "purpose"):
            text(row[k])
        last = b
    if abs(last - duration) > 0.05:
        raise ValueError("Last event does not reach the end")
    for cue in cues:
        if not 0 <= cue["start"] < cue["end"] <= duration + 0.05 or cue["role"] not in ("旁白", "對白", "不明"):
            raise ValueError("Invalid speech interval or role")
        for k in ("who", "text", "basis"):
            text(cue[k])


ASSETS = Path(__file__).resolve().parent.parent / "assets"

def copy_cell(value):
    return '<span class="copy-text" data-copy tabindex="0" role="button" aria-label="複製這格提示詞">'+text(value)+'</span>'

def editorial_tail(d):
    cues = d.get('speech', [])
    if 'speech' not in d or not isinstance(cues,list):
        raise ValueError("Provide ordered speech cues, or [] with a truthful transcript_status")
    lines = [c['text'] if d.get('single_speaker') else f"{c['who']}：{c['text']}" for c in cues]
    if any(c['start']>n['start'] for c,n in zip(cues,cues[1:])):
        raise ValueError("Speech cues must be in chronological order")
    notes = d.get('writing',[])
    extensions = d.get('extensions',[])
    if not notes or not 2<=len(extensions)<=3:
        raise ValueError("Both report modes need writing analysis and two or three distinct extensions")
    out=[heading('原聲','完整逐字稿'),'<p class="scope">'+text(d['transcript_status'])+'</p>']
    if lines:
        out.append('<button type="button" class="copy-all">複製全部逐字稿</button><div id="full-transcript">'+text('\n'.join(lines))+'</div>')
    out += [heading('文案','同類文案怎樣寫')]
    for name, detail in notes:
        out.append(label(text(name),text(detail)))
    out += [heading('系列','共通元素與延伸方向'),'<p class="takeaway">'+text(d['invariant'])+'</p>']
    for i,e in enumerate(extensions,1):
        out.append(f'<article class="extension"><span class="chip">提案 {i:02}</span><h3>{text(e["name"])}</h3>'+
                   label('保留甚麼',text(e['keep']))+label('改變甚麼',text(e['vary']))+label('如何做一集',text(e['episode']))+'</article>')
    return ''.join(out)

def heading(k, title):
    return f'<h2><span class="chip">{text(k)}</span><span>{text(title)}</span></h2>'


def time_cell(a, b, ident):
    return (f'<td class="timecol"><b class="chip">{text(ident)}</b><div class="range">'
            f'<time>{clock(a)}</time><span>至</span><time>{clock(b)}</time></div>'
            f'<small>{b-a:.2f} 秒</small></td>')


def source_frame(src, t, identity):
    jpg = subprocess.check_output(["ffmpeg","-nostdin","-v","error","-ss",str(t),"-i",str(src),"-map","0:v:0","-frames:v","1",
                                   "-vf","scale='min(1440,iw)':-2","-c:v","mjpeg","-q:v","2","-f","image2pipe","pipe:1"])
    if not jpg.startswith(b"\xff\xd8"):
        raise ValueError(f"No decoded frame at {t}")
    name = text(f'{identity} · 原幀 {clock(t)}')
    icon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg>'
    return (f'<figure><button class="frame-zoom" type="button" aria-haspopup="dialog" aria-label="放大：{name}">'
            f'<img alt="{name}" src="data:image/jpeg;base64,{base64.b64encode(jpg).decode()}"><span class="lens">{icon}</span></button>'
            f'<figcaption>{clock(t)}　原幀</figcaption></figure>')


def document_end():
    return '''<span class="copy-status" aria-live="polite"></span></main>
<dialog id="frame-view" aria-labelledby="frame-label"><div class="viewer-bar"><b id="frame-label"></b><button type="button" class="viewer-close" aria-label="關閉放大圖">關閉</button></div><div class="viewer-canvas"></div></dialog><script>
(()=>{const notice=document.querySelector('.copy-status'),dialog=document.querySelector('#frame-view'),canvas=dialog.querySelector('.viewer-canvas');let hide,opener;
document.documentElement.classList.add('enhanced');
document.addEventListener('click',e=>{const trigger=e.target.closest('.frame-zoom,.rebuild-preview-card');if(!trigger)return;opener=trigger;const img=trigger.querySelector('img');canvas.replaceChildren(img?img.cloneNode():document.createTextNode(trigger.innerText));dialog.querySelector('#frame-label').textContent=img?.alt||'重建建議';dialog.showModal();dialog.querySelector('.viewer-close').focus()});
dialog.querySelector('.viewer-close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener('close',()=>{canvas.replaceChildren();if(opener)opener.focus({preventScroll:true})});
async function copy(el){const value=el.textContent;let ok=false;
try{await navigator.clipboard.writeText(value);ok=true}catch(_){
const a=document.createElement('textarea');a.value=value;a.style.cssText='position:fixed;opacity:0;left:0;top:0';document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch(_){}a.remove();el.focus({preventScroll:true})}
if(!ok){const range=document.createRange();range.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(range)}
notice.textContent=ok?(el.id==='full-transcript'?'已複製全部逐字稿':'已複製提示詞'):'已選取文字，請用系統複製';clearTimeout(hide);hide=setTimeout(()=>notice.textContent='',1800)}
document.addEventListener('click',e=>{if(e.target.closest('.copy-all')){copy(document.querySelector('#full-transcript'));return}const el=e.target.closest('[data-copy]');if(el)copy(el)});
document.addEventListener('keydown',e=>{if(e.target.matches('[data-copy]')&&['Enter',' '].includes(e.key)){e.preventDefault();copy(e.target)}})})();
</script></html>'''


def document_top(title, kind, summary, stats, coverage):
    font = base64.b64encode((ASSETS/"ReportSansTC.woff2").read_bytes()).decode()
    style = "@font-face{font-family:ReportSans;font-weight:100 900;src:url(data:font/woff2;base64,"+font+") format('woff2');font-display:block}"+(ASSETS/"report.css").read_text(encoding="utf-8")
    license_text = escape((ASSETS/"OFL.txt").read_text(encoding="utf-8"))
    chips = ''.join(f'<span class="metric">{text(v)}</span>' for v in stats.split('　／　'))
    return (f'<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="color-scheme" content="only light"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{text(title)}</title><style>{style}</style><template id="font-license">{license_text}</template><main>'
            f'<header><div class="eyebrow"><span>ALTER CREATOR</span><span class="chip">{text(kind)}</span></div><h1>{text(title)}</h1><p class="lede">{text(summary)}</p><div class="metrics">{chips}</div><p class="scope">{text(coverage)}</p></header>')


def label(k, v):
    return f'<p><span class="key">{k}</span>{v}</p>'


def build(src, data):
    info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_format", "-of", "json", str(src)]))
    validate(data, float(info["format"]["duration"]))
    cues = data["speech"]
    parts = [document_top(data["title"],"原片分鏡",data["summary"],f'{len(data["events"])} 個事件　／　{clock(data["duration"])}　／　{len(cues)} 條語音紀錄',data["coverage"])]
    chapter = None
    for index, row in enumerate(data["events"], 1):
        if chapter != row["chapter"]:
            if chapter is not None:
                parts.append("</tbody></table>")
            chapter = row["chapter"]
            parts.append(heading("分鏡",chapter)+'<table class="timeline"><thead><tr><th>時間段</th><th>原片截圖 / 重建後效果（點擊放大）</th><th>畫面與作用</th><th>勾選</th></tr></thead><tbody>')
        ident=f'S{index:02}'
        frames = [source_frame(src,t,ident) for t in row["frames"]]
        a, b = row["start"], row["end"]
        ids='、'.join(f'V{j:02}' for j,c in enumerate(cues,1) if c['start']<b and c['end']>a)
        rb_html = (f'<button type="button" class="zoom rebuild-preview-card" data-zoom-title="{ident} 重建後效果"><img class="rebuild-preview-img" src="{text(row["rebuild_frame"])}" alt="{ident} 重建後效果"><small>{text(row.get("rebuild_note") or row.get("edit") or "原生圖層重建預覽")}</small></button>' if row.get("rebuild_frame") else f'<button type="button" class="zoom rebuild-preview-card" data-zoom-title="{ident} 重建後效果"><strong>{text(row.get("edit") or "原生圖層重建")}</strong><small>{text(row.get("screen") or row.get("sound") or "以可編輯 FX/T/A 圖層重建")}</small></button>')
        dec_html = (f'<td class="decision-cell"><div class="decision-pills">'
                    + ''.join(f'<label class="decision-pill"><input type="radio" name="d-{ident}" value="{opt}" {"checked" if opt=="要照做" else ""}><span>{opt}</span></label>' for opt in ("要照做","改一下","不要"))
                    + f'</div><textarea class="decision-note" placeholder="補充修改建議（選填）"></textarea></td>')
        parts.append(f'<tr data-shot="{ident}" data-title="{text(row["title"])}">'+time_cell(a,b,ident)+'<td><div class="compare-grid"><div class="compare-col"><span class="cap">原片截圖</span><div class="still">'+''.join(frames)+'</div></div><div class="compare-col"><span class="cap">重建後效果</span>'+rb_html+'</div></div></td><td>'
                     +f'<b class="event-title">{text(row["title"])}</b>'+label("構圖／光色",text(row["composition"]))+label("動作",text(row["motion"]))
                     +f'<p class="takeaway">{text(row["purpose"])}</p>'+ (label("語音索引",ids) if ids else '')+'</td>'+dec_html+'</tr>')
    parts.append('</tbody></table>'+heading("技法","剪接與動態效果")+'<table class="analysis"><thead><tr><th>時間段</th><th>剪接／特效</th><th>畫面字</th><th>聲響</th></tr></thead><tbody>')
    for i,r in enumerate(data['events'],1):
        parts.append('<tr>'+time_cell(r['start'],r['end'],f'S{i:02}')+''.join(f'<td data-label="{k}">{text(r[key])}</td>' for k,key in [('剪接／特效','edit'),('畫面字','screen'),('聲響','sound')])+'</tr>')
    parts.append('</tbody></table><section class="appendix">'+heading("聲音","旁白與角色對白")+'<table class="analysis"><thead><tr><th>時間段</th><th>聲音歸屬</th><th>原文</th><th>來源及校讀</th></tr></thead><tbody>')
    for j, c in enumerate(cues, 1):
        raw=label('機器辨識（未校）',text(c['asr'])) if c.get('asr') else ''
        parts.append('<tr>'+time_cell(c['start'],c['end'],f'V{j:02}')+f'<td data-label="說話人">{text(c["role"])}／{text(c["who"])}</td><td data-label="原文">{text(c["text"])}{raw}</td><td data-label="來源">{text(c["basis"])}</td></tr>')
    parts.append('</tbody></table>'+heading("結論","可保留與可改善之處") + ''.join(f"<p class=\"note\">{text(x)}</p>" for x in data["notes"])+'</section>')
    if data.get('prompts'):
        parts.append('<h2>製作提示詞</h2>'+''.join('<p class="prompt">'+copy_cell(v)+'</p>' for v in data['prompts']))
    copy_bar = r'<section class="copy-bar" id="copy-bar"><h2>一鍵複製提示詞</h2><div class="copy-bar-actions"><button type="button" class="copy-prompt-btn" id="copy-decisions">一鍵複製勾選結果提示詞</button><span class="copy-status" id="copy-decisions-status" role="status"></span></div><textarea class="copy-output" id="copy-decisions-out" readonly aria-label="產生的 AI 提示詞"></textarea></section><script>(()=>{const o=document.getElementById("copy-decisions-out"),st=document.getElementById("copy-decisions-status"),b=document.getElementById("copy-decisions");if(!o||!b)return;const mk=()=>{const ls=["請按以下解構報告勾選結果，在 Alter Cut Studio 以原生可編輯圖層重建："];document.querySelectorAll("tr[data-shot]").forEach(tr=>{const p=tr.querySelector("input[type=radio]:checked")?.value||"要照做",n=tr.querySelector(".decision-note")?.value.trim()||"";ls.push("- "+tr.dataset.shot+" "+(tr.dataset.title||"")+"：【"+p+"】"+(n?" 備註："+n:""));});return ls.join("\n");};const sy=()=>{o.value=mk();};document.addEventListener("change",sy);document.addEventListener("input",sy);sy();b.addEventListener("click",async()=>{sy();try{await navigator.clipboard.writeText(o.value);st.textContent="已複製提示詞，可貼回 AI 聊天室。";}catch{o.select();st.textContent="請按 Ctrl/Cmd+C 複製。";}});})()</script>'
    parts.extend([copy_bar,editorial_tail(data),document_end()])
    return ''.join(parts)


def save_report(report, args):
    if args.html.exists() or (args.pdf and args.pdf.exists()):
        raise FileExistsError("Choose new output filenames")
    with args.html.open("x", encoding="utf-8") as f:
        f.write(report)
    if args.pdf:
        exe = args.browser or next((shutil.which(n) for n in ("chromium","google-chrome","chrome","msedge") if shutil.which(n)), None)
        if not exe:
            raise SystemExit("HTML saved; select an installed Chromium browser with --browser to export PDF")
        with tempfile.TemporaryDirectory() as profile:
            subprocess.run([exe,"--headless","--disable-gpu","--disable-background-networking","--no-first-run",
                            f"--user-data-dir={profile}","--no-pdf-header-footer","--virtual-time-budget=2000",
                            f"--print-to-pdf={args.pdf.resolve()}",args.html.resolve().as_uri()],check=True,timeout=90)
        with args.pdf.open("rb") as f:
            if f.read(5) != b"%PDF-":
                raise ValueError("Invalid PDF: verify rendered pages before delivery")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    for name in ("source", "ledger", "html"):
        p.add_argument(name, type=Path)
    p.add_argument("--pdf", type=Path)
    p.add_argument("--browser", help="Installed Chromium executable")
    args = p.parse_args()
    if args.html.exists() or (args.pdf and args.pdf.exists()):
        p.error("Choose new output filenames")
    report = build(args.source.resolve(strict=True), json.loads(args.ledger.read_text(encoding="utf-8")))
    save_report(report,args)
