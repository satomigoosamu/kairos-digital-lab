# v1.7.20｜Phase 0 JSON 貼上 BOM 相容修復

日期：2026-11-25。基線 work/kdl-v1719-w05h v1.7.19，修改前 186/186 單元測試通過。新獨立副本 work/kdl-v1720-phase0；原來源及 D 槽不變。未重查遠端/正式站，不宣稱已同步；未提交、推送或部署。

## 缺口、改善與差異
合成 JSON 在開頭含 U+FEFF BOM 時，JSON 分頁貼上後 parseQuestionsFromJson 直接 JSON.parse，會拒絕有效內容。修復前新增測試 3 項中 2 項有效 BOM 案例失敗，無效資料阻擋案例通過。
只在 JSON 匯入解析入口移除一個位於字串最前方的 BOM；不全面 trim/替換，不移除題幹/選項內部 U+FEFF，不修復壞 JSON 或補答案。正常陣列及 questions 封套相容，重複 BOM 仍拒絕。瀏覽器檔案解碼可能自行處理 BOM，本輪主要重現與修復的是貼上入口，不誇大所有檔案環境都會失敗。
新增三項單元測試與 p0-json-bom-browser，納入標準/建置回歸命令。更新 package/lock/AGENTS 及企劃；畫面/資料格式/答案規則不變。另新增 PHASE0_GAPS.md，分開已修復問題與尚待核查項目。

## 驗證
- npm ci --offline --no-audit --no-fund --cache ../kdl-v176-npm-cache：成功安裝 140 packages。esbuild 未核准腳本提示保留，未放寬腳本。
- npm test：189/189，新增 3 項 BOM 回歸，兩項有效案例先紅後綠。
- npm run build：成功，主 JS 716.31 kB / gzip 214.71 kB，仍有 >500 kB 提示。
- npm run dev -- --host 127.0.0.1：成功，驗證後停止。npm run test:browser：Chromium 啟動權限失敗，不能列為通過。
- npm run test:browser:build：隔離 Chromium 1255 全串接退出 0，原學習/W01–W04/W05B–E/W05G、BOM 新流程及正式 v1.7.20/PDF worker 均通過。
- 新流程 320/390/1440px：貼上 BOM JSON 預覽、建立、保存正確答案與 reload；改成越界答案會清除舊預覽、阻擋建立且無專案寫入；無水平溢出。
- 全部合成資料。未動 PDF 版面/公式，沒有實體手機/iOS Safari 或真實題庫逐題驗收。無 UI 改版，未新增目視截圖。

## 套用與回復
KDL-v1.7.20-from-v1.7.19-Phase0-JSON-BOM.zip 僅適用完整 v1.7.19；不可直接套至遠端 v1.7.2、v1.7.7 或 D 槽 v1.7.5。先保留完整程式與瀏覽器資料，依相對路徑及 manifest 核對，由使用者自行發布。
回復程式可直接改用保留的 work/kdl-v1719-w05h。若已套用，取回原 AGENTS、package/lock、pdfParserCore、tests/build-browser、MASTER_PLAN，移出新增 json-bom.test、p0-json-bom-browser、PHASE0_GAPS 及本文件，再依 lockfile 安裝建置。不清除 IndexedDB/LocalStorage，沒有資料遷移；已匯入題目格式仍相容舊版。若要刪除新建合成專案，使用既有 UI 操作，程式回復不自動刪資料。

## 下一步與限制
下一小批先驗證匯入抽屜的 dialog 語意、Escape/Tab/焦點返回與 parsing/saving 保護，重現後提出最小修復；複雜 PDF 合成矩陣與實體平台/內容人工驗收仍待證據。Phase 0 未結案。App 延後、摩斯電碼只記錄；不接後端/AI、不更動金流/授權、不使用真實題庫、不部署、不任意提交。
