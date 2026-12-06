# v1.7.17｜W05F 全站偏好接入共用儲存

日期：2026-11-25。基線 work/kdl-v1716-w05e v1.7.16（修改前 163/163 單元測試通過），獨立副本 work/kdl-v1717-w05f；來源與 D 槽未修改。沿用先前核對的 Git 基底，本批未重新查核遠端或正式站，不宣稱已同步。未提交、推送或部署。

## 改善與差異
- preferences.js 讀寫改用既有 createVersionedStorage，移除重複 JSON/預設/寫入處理；共用介面本身不變。
- 外層保留 normalizePreferences、部分更新驗證與合併、原有警告、布林儲存結果。load/save App 介面與 UI 不變。
- 不改 kairos_study_prefs_v3、舊 payload、預設、導覽 ID 或題庫；讀取不寫回，不新增版本欄位或遷移。
- 新增兩項契約測試：24 組深淺色/六導覽/兩專案選擇組合讀取原值及連續部分更新；quota 後重試與獨立預設。舊五項偏好驗證與 W05D/E 瀏覽器持續回歸。
- 同步 package/lock/AGENTS 1.7.17、備份契約及 W05 驗收清單。

## 驗證
- npm ci --offline --no-audit --no-fund --cache ../kdl-v176-npm-cache：成功，140 packages。esbuild 未核准安裝腳本提示仍在，未放寬腳本。
- npm test：165/165，全為合成案例。
- npm run build：成功，主 JS 716.29 kB / gzip 214.69 kB；>500 kB 提示保留。
- npm run dev -- --host 127.0.0.1：成功，驗證後停止。npm run test:browser：Chromium 啟動權限失敗，不列為通過。
- npm run test:browser:build：隔離 Chromium 1255 完整串接命令退出 0；原五套學習流程、W01–W04、W05B–E、正式 v1.7.17/PDF worker 全通過。覆蓋 320/390/1440px、壞偏好/儲存失敗/重試、主題與導覽恢復、配置備份、題庫及續答保留。
- 本批無視覺改版，未新增目視截圖；實體手機/iOS Safari、全站螢幕閱讀器及真實題庫人工驗收未完成。

## 套用與回復
KDL-v1.7.17-from-v1.7.16-W05F.zip 僅適用完整 v1.7.16；不可直接套至遠端 v1.7.2、v1.7.7 或 D 槽 v1.7.5。先保留完整程式與瀏覽器資料，依相對路徑與 manifest 核對，由使用者自行發布。
回復程式可直接改用保留的 work/kdl-v1716-w05e。若已套包，取回原 AGENTS、package/lock、preferences.js、preferences.test、MASTER_PLAN、W05_ACCEPTANCE、W05_BACKUP_CONTRACT，移出新增本文件，再依 lockfile 安裝建置。不清除 IndexedDB/LocalStorage。格式未變，原資料可由舊版讀取；程式回復不撤銷使用者已儲存的偏好變更。

## 限制與下一步
本批只完成全站偏好共用介面接入；G18 尚有獨立讀寫，下一小批保留 sanitize/版本提示/明確儲存語意後接入，再驗證升版/no-op/未知版本及失敗回復矩陣。不為結案硬搬資料，不宣稱跨儲存原子性或多分頁衝突合併。W07 才是統一備份中心；W05/Phase 0 未整體結案。
App 延後、摩斯電碼只記錄；不接後端/AI、不改正式金流/授權、不使用真實題庫、不部署、不任意提交。
