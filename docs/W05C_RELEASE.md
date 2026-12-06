# v1.7.14｜W05C G18 換算配置備份

日期：2026-11-25。基線 work/kdl-v1713-w05b v1.7.13，原副本保留；新副本 work/kdl-v1714-w05c。沿用先前核對的 Git 基底 593b94c，本批未重查遠端或正式站，不宣稱已同步。未提交、推送、部署或修改 D 槽。

## 改善與差異
1. G18 個人化換算新增配置匯出與還原：常用類別順序、快捷組合、最多 20 筆歷史、顯示精度。介面明示範圍及本機下載檔保管責任。
2. 嚴格驗證版本、類別、單位、壓力基準、精度、重複快捷/釘選、歷史時間與原始輸入可換算性；整份錯誤即阻擋，不靜默略過或截短。額外欄位不導入，匯出/讀取限制 256 KiB。
3. 原生 dialog 預覽類別順序、快捷/歷史筆數及精度；取消/Escape 不寫入。確認後單 key 寫入成功才更新畫面，quota 失敗保留目前配置。可選同檔重試。
4. 保留現有 key kairos.g18.converter.v1、payload version 1、原公式及原有載入/編輯流程；不做自動遷移。現有 sanitize 載入仍可整理壞資料，本批嚴格驗證只作用於備份邊界，不冒稱已重寫整個儲存層。
5. 延用原黑金/暖紙白、字型與按鈕設計，390px 深色畫面目視檢查。同步 package/lock/AGENTS 版本、備份契約與測試命令。

## 驗證
- 修改前 v1.7.13 npm test：149/149。
- npm ci --offline --no-audit --no-fund --cache ../kdl-v176-npm-cache：成功安裝 140 packages。未放寬安裝腳本；esbuild 未核准腳本提示保留。
- npm test：154/154，新增 5 項配置與備份驗證測試。
- npm run build：成功；主 JS 710.56 kB / gzip 212.00 kB，仍有 >500 kB 提示。
- npm run dev -- --host 127.0.0.1：啟動成功，測試後停止。npm run test:browser：Chromium 權限啟動失敗，不能列為標準命令通過。
- npm run test:browser:build：隔離 Chromium 1255 全套通過，涵蓋原五套學習、W01–W04、W05B/W05C 及正式 PDF worker。
- W05C 320/390/1440px：匯出 JSON 內容、預覽/取消/Escape、無效歷史阻擋、quota 原 storage 保留、成功還原/重新整理、空常用清單、IndexedDB 合成專案/續答/工作台原值保留與無水平溢出。
- 全部合成資料，不代表實際題庫、實體手機/iOS Safari 或全站無障礙全面驗收。

## 套用與回復
KDL-v1.7.14-from-v1.7.13-W05C.zip 僅適用完整 v1.7.13；不可直接套到 v1.7.7、遠端 v1.7.2 或 D 槽 v1.7.5。先保留完整程式與瀏覽器資料，依相對路徑及 manifest 核對；由使用者自行決定發布。
程式回復：改用未修改的 work/kdl-v1713-w05b。若已套包，從套用前副本還原 AGENTS、package/lock、EngineeringConverter、tests/build-browser、MASTER_PLAN 與 W05_BACKUP_CONTRACT；移出新增 converterBackup、ConverterBackupControls、converter-backup.test、w05c-browser 及本文件，再依 lockfile 安裝建置。不清除 IndexedDB/LocalStorage。
配置回復：還原前先匯出目前換算配置，需撤回時重新匯入該備份並確認。程式回復不會回復已確認的設定變更；舊版可讀相同 schema。

## 限制與下一步
目前輸入與目前單位組合不在備份內，還原時維持當頁狀態。題庫、續答、工作台、主題不包含；無跨分頁衝突合併、跨儲存交易或全工具備份。G18 核心公式未改，專業情境仍須人工判斷。歷史只存本機檔案，測試未用工作/真實資料。
下一批核對全站偏好 schema、導覽參照與失敗提示，再評估專屬備份；不直接合併跨儲存還原。W05 及 Phase 0 未整體結案。App 延後、摩斯電碼只記錄；不更動正式金流、不加前端授權後門、不接後端或 AI、不部署、不任意提交。
