// 複製文字：新方法用唔到（例如手機經普通網址開）就用舊方法，兩樣都唔得先話失敗
export async function copyPlain(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const back = document.activeElement, t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); back?.focus?.({ preventScroll: true }); return ok;
}
