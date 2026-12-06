# v1.7.18｜W05G G18 共用儲存接入

日期：2026-11-25。基線 work/kdl-v1717-w05f v1.7.17，修改前 165/165 單元測試通過。新獨立副本 work/kdl-v1718-w05g，來源與 D 槽不變。未重查遠端或正式站，不宣稱已同步；未提交、推送、部署。

## 改善與差異
- converterStorage.js 改用既有 createVersionedStorage，讀與寫採不同正規化策略，保留原來不對稱行為：讀取未知版本暫用預設並提示；明確儲存仍用 sanitize 整理。
- sanitize 原碼、換算公式、UI、key kairos.g18.converter.v1、payload version 1 與所有更新工具函式不變。讀取不寫回，不自動遷移。
- 原「版本不相容」與「無法讀取」提示保持區分。儲存回傳布林值，既有 UI 的 quota 失敗只保留當頁行為不變。
- 新增 6 項單元測試：有效設定 round-trip、部分損壞只在記憶體整理、前 20 筆有效歷史、未知版本/壞 JSON 分別提示及原值保留、明確未知版本儲存/失敗重試、獨立預設。
- 新增 W05G 瀏覽器流程並納入標準/建置回歸命令。同步 package/lock/AGENTS、企劃與驗收契約。

## 測試
- npm ci --offline --no-audit --no-fund --cache ../kdl-v176-npm-cache：成功安裝 140 packages，未放寬安裝腳本；esbuild 未核准腳本提示保留。
- npm test：171/171，全為合成案例。
- npm run build：成功，主 JS 716.27 kB / gzip 214.70 kB，仍有 >500 kB 提示。
- npm run dev -- --host 127.0.0.1：啟動成功，驗證後停止。npm run test:browser：Chromium 啟動權限失敗，不列為通過。
- npm run test:browser:build：隔離 Chromium 1255 全串接退出 0。原五套學習、W01–W04、W05B–E、W05G 及 production v1.7.18/PDF worker 全通過。
- W05G 320/390/1440px：未知版本原字串保留、明確精度變更才儲存、quota 原 storage 保留與僅當頁警告、重試與 reload。既有備份回歸繼續確認題庫/續答/配置保留。
- 無 UI 改版，未新增目視截圖；真實題庫、實體手機/iOS Safari、全站螢幕閱讀器驗收未完成。

## 套用與回復
KDL-v1.7.18-from-v1.7.17-W05G.zip 僅適用完整 v1.7.17，不可直接套至遠端 v1.7.2、v1.7.7 或 D 槽 v1.7.5。先保留完整程式與瀏覽器資料，依相對路徑與 manifest 核對，由使用者自行發布。
回復程式最簡單為改用未修改的 work/kdl-v1717-w05f。若已套包，取回原 AGENTS、package/lock、converterStorage、tests/build-browser、MASTER_PLAN、W05_ACCEPTANCE、W05_BACKUP_CONTRACT，移出新增 converter-storage.test、w05g-browser 與本文件，再依 lockfile 安裝建置。不清除 IndexedDB/LocalStorage。key/schema 相容，程式回復不撤回使用者已儲存的配置；需回復配置請事先匯出換算備份。

## 限制與下一步
共用設定 I/O 已接入工作台、全站偏好與 G18；IndexedDB 學習與續答仍由專屬引擎管理，不宣稱跨儲存原子性。G18 載入整理可能忽略壞項目，這是保留的舊行為；備份還原仍採獨立嚴格驗證。多分頁衝突與未來未知 schema 遷移不在本批。
下一小批建立可重現的升版/no-op/未知版本保留與失敗回復矩陣，先明定版本策略；現有 schema 未變，不為結案硬搬資料。W05/Phase 0 未整體結案，W07 統一備份中心尚未實作。App 延後，摩斯電碼只記錄；不接後端/AI、不改金流/授權、不用真實題庫、不部署、不任意提交。
