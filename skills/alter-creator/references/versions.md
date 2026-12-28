# 版本、選擇與配方

## 三種紀錄

選擇只改接受紀錄；已委託交付的作品，選定後依[選版後交付](delivery.md)整理，不將版本目錄直接當作品牌成品目錄。已登記來源不搬動，歸檔用可驗證副本。

版本是一條影片及其 source、聲音、素材、QA、SHA，另開 v001 等 create-only 目錄。決定保存 Owner 原話、選項、時間、版本與理由，append-only；接受不代表技術驗收通过。配方是接受且必要 QA 完成的來源包，新內容替換後仍須再檢查。

Git／HyperFrames history 管工程恢復；本工具管人可見的影片譜系，互不代替。

新方向用相同內容、素材、聲音、尺寸、長度樣片比較畫法。一般兩個候選，最多三四個，原技能有具體要求依它。已接受風格只修訂時，直接比接受版／修訂版，標改過的時間點，不自動多做長片。

比較沿用 model-evaluation-journal：先播放器／差異／選擇／備註，黑白灰無圖示，繁中／English，原片不轉灰。必有相若／全部不選／暫不判断。沒做網站可用 chat 影片連結與同等選項，不假裝有界面。

「B 開頭＋A 案例」記 mix，另開版本、驗接縫後再讓 Owner 看。模型／參數公平比較只改一變量；聲音、框架、文案同時改只作整體偏好。決定回條可供比較目錄匯入。

## 工具

沿用 `.video-production` 路徑，不遷移、不清空舊紀錄。雙核心採用證據是完整創作配方的凍結條件；普通實拍剪輯、純音軌或字幕修訂未用兩核心時如實留 candidate，可交付已核對的修訂，但不可冒稱凍結創作配方。剪輯工作台的原生 revision 另保留。

工具在 Mac／Linux 使用 Python 標準庫、檔案鎖與 ffprobe；Windows 可經既有 Mac／Linux 執行端使用。不產片、不联网、不刪版本。project 必須是本次工程／execution copy，不用原素材目錄或技能目錄。

```sh
python3 <skill>/scripts/versions.py new --project <project> --reason "第一版"
python3 <skill>/scripts/versions.py new --project <project> --parent v001 --reason "改開場節奏"
```

在新版本 source/、output/ 製作。登記 source 必須包含重建需要的 brief、spec、實作、時間軸與素材表；大型媒體可用 immutable path＋SHA 來源表，不一定複製。

QA 檔 schema：

```json
{
  "skill_use": {
    "video-shotcraft": {"reference": "selected recipe/demo", "application": "where and how used"},
    "huashu-art-motion": {"reference": "selected grammar/spec", "application": "where and how used"}
  },
  "checks": [
    {"id": "engine-check", "status": "pass", "evidence": "qa/engine.log"},
    {"id": "visual-reviewed", "status": "pass", "evidence": "qa/visual.md"},
    {"id": "temporal-reviewed", "status": "pass", "evidence": "qa/motion.md"},
    {"id": "audio-reviewed", "status": "pass", "evidence": "qa/audio.md"},
    {"id": "full-decode", "status": "pass", "evidence": "qa/decode.log"},
    {"id": "independent-review", "status": "pass", "evidence": "qa/reviewer.md"}
  ]
}
```

evidence 相對版本目錄且必須存在；無聲片 audio-reviewed 可 not_applicable＋reason。沒做的寫 unknown／fail 或省略，工具標 candidate。回條结构、檔案完整性過關不證明画面好看、聲音好聽，也不代替實際 QA。

```sh
python3 <skill>/scripts/versions.py register --project <project> --version v001 \
  --video .video-production/versions/v001/output/film.mp4 \
  --qa .video-production/versions/v001/qa.json \
  --source .video-production/versions/v001/source/design.md \
  --source .video-production/versions/v001/source/main.py
python3 <skill>/scripts/versions.py list --project <project>
python3 <skill>/scripts/versions.py decide --project <project> --version v001 \
  --choice accept --human-quote "我揀第一版，保留呢個節奏"
python3 <skill>/scripts/versions.py freeze --project <project> --version v001 --name case-explainer
```

登記一次後不能重寫；修影片或 QA 先 new。decide 支援 accept、equal、reject、defer、mix，只有 accept 更新接受版。human-quote 必須是真人本次輸入，不可由 agent 代選。接受可早於 verified，但 freeze 必須目前接受版＋必要检查全通過。

freeze 将已登記源、影片、QA與證據存入项目 `.video-production/recipes/<name>@r001/`；新凍結加版、不覆盖。匯入 media-use 个人 recipes 时先讀其實際格式，不直接改名假裝相容；不自動晉升全域。

list／decide／freeze 重算已登記 SHA；任何 source／影片／QA／證據漂移失敗，不偷偷刷新 hash，也不替換接受版。事件使用檔案鎖，未完成操作保留目錄，無自動清理。
