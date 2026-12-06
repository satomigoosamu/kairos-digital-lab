# v1.7.15｜W05D 全站偏好驗證與儲存提示

日期：2026-11-25。基線為已交付 work/kdl-v1714-w05c v1.7.14，基線 154 項單元測試通過；新獨立副本 work/kdl-v1715-w05d，原來源及 D 槽未修改。本批未重新查核遠端，不宣稱 GitHub 或正式站已同步；未提交、推送、部署。

## 具體改善與差異
- 新增純偏好驗證模組，允許 darkMode 布林值、既有導覽 ID、null/非空字串專案 ID；缺欄位沿用舊預設，額外欄位不存入。字串 false 不再被視為真。
- 壞 JSON、錯誤型別/導覽、讀取權限失敗會採安全預設並提示；讀取不覆寫原值、不清除資料。專案 ID 是否存在仍由已載入的專案清單判斷，失效時顯示第一個專案或空畫面，不在 mount 改寫設定。
- loadPreferences 舊資料回傳介面保留，新增 loadPreferencesState 提供提示；savePreferences 回傳成功/失敗，不再靜默忽略 quota。
- App 保留當頁最新偏好，失敗時仍可操作主題/導覽，但提示目前只留本頁；下次明確操作成功一併保存當頁最新主題、分類與選擇，避免重試遺漏未保存的主題。
- 將主題儲存移出 React state updater，避免 updater 重跑時產生寫入副作用。沿用原 key kairos_study_prefs_v3 與無 payload version 的舊格式，不遷移、不改題庫/工作台/G18 key。
- 顯示一段全站狀態提示，保留原品牌色、字型及功能。同步版本、測試命令與備份契約。

## 本輪驗證
- npm ci --offline --no-audit --no-fund --cache ../kdl-v176-npm-cache：成功，140 packages。esbuild 未核准安裝腳本提示保留，未放寬腳本。
- npm test：159/159，新增 5 項偏好合約測試，涵蓋舊部分設定、型別/導覽、原值保留、部分更新白名單、quota/拒絕讀取。
- npm run build：成功；主 JS 711.73 kB / gzip 212.72 kB，仍有 >500 kB 提示。
- npm run dev -- --host 127.0.0.1：成功啟動，驗證後停止。npm run test:browser：Chromium 啟動權限失敗，不能列為通過。
- npm run test:browser:build：隔離 Chromium 1255 全套通過，包含原五套學習、W01–W04、W05B/C/D 及正式 PDF worker。
- W05D 320/390/1440px：損壞設定原值保留與安全深色預設、quota 明示、當頁切頁/主題可用、成功重試一併存最新主題、reload、失效專案參照 fallback、IndexedDB 合成題庫/工作台/G18 保留與無水平溢出。
- 僅合成資料，未驗真實題庫、實體手機/iOS Safari 或完整螢幕閱讀器。

## 套用及回復
KDL-v1.7.15-from-v1.7.14-W05D.zip 僅適用完整 v1.7.14。不得直接套遠端 v1.7.2、v1.7.7 或 D 槽 v1.7.5。先保留完整程式與瀏覽器資料，依相對路徑/manifest 核對，使用者自行發布。
回復程式可直接改用未修改的 work/kdl-v1714-w05c；若已套包，取回先前 AGENTS、package/lock、App、storage、tests/build-browser、MASTER_PLAN、W05_BACKUP_CONTRACT，移出新增 preferences.js、preferences.test、w05d-browser 及本文件，再依 lockfile 安裝建置。不清除 IndexedDB/LocalStorage。格式相容，舊版可讀。
讀取不改資料；使用者明確操作成功可能取代壞偏好或去除額外欄位。需回復設定應事先自行保留該 key 原值，程式回復不會復原已保存的偏好。

## 限制與下一步
偏好未納入下載備份；不新增 schema version、不提供跨分頁衝突合併、自動重試、跨儲存交易或全工具備份。若本頁曾儲存失敗後直接關閉，未保存的選擇會遺失，提示已明示。
下一小批定義可攜式主題/導覽偏好備份，專案 ID 的跨瀏覽器參照須明確處理；再整理 W05 尚未完成的整合/遷移驗收清單。Phase 0 未結案，App 延後，摩斯電碼只記錄。未接後端/AI、不更改金流或授權、不部署、不任意提交。
