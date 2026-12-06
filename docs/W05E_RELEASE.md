# v1.7.16｜W05E 可攜式主題/導覽備份與驗收缺口

日期：2026-11-25。基線已交付 work/kdl-v1715-w05d v1.7.15，修改前 npm test 159/159；新獨立副本 work/kdl-v1716-w05e。原來源/D 槽不變，未任意提交、推送或部署。本批未重查 GitHub 或正式站，不宣稱已同步。

## 改善與差異
- 共用頁尾上方新增預設收合的主題與導覽備份入口，任何頁面都能匯出當頁深淺色/開啟頁面，不增加模組或占用題庫名額。
- kairos-preferences-backup/version 1，只攜帶 darkMode 與 activeDomain。刻意排除 activeTabId，還原時保留此瀏覽器目前本機專案，避免跨裝置無效參照。其餘欄位不導入。
- 16 KiB 限制、完整欄位驗證、錯檔/未知版本阻擋；預覽主題/頁面，取消預設焦點、Escape 可取消。儲存成功才改主題與導覽；quota 失敗原 storage/UI 保留。
- 沿用舊 preferences key/payload，無自動遷移，不改金流/授權/後端/AI。保持品牌設計，390px 預覽目視檢查。
- W05_ACCEPTANCE.md 明確列出已完成範圍與缺口，統一中心屬 W07；不將分項備份當 W05/Phase 0 結案。

## 測試結果與限制
- npm ci --offline --no-audit --no-fund --cache ../kdl-v176-npm-cache：成功安裝 140 packages；esbuild 未核准腳本提示保留，未放寬腳本。
- npm test：163/163，新增 4 項可攜式備份合約測試。
- npm run build：成功，主 JS 716.40 kB / gzip 214.70 kB，>500 kB 提示保留。
- npm run dev -- --host 127.0.0.1：啟動成功、驗證後停止。npm run test:browser：Chromium 權限啟動失敗，不能列為通過。
- npm run test:browser:build 首輪原五組學習、W01–W04、W05B/C/D 全通過；W05E 比對無效 synthetic-session 占位字串時失敗，原因為開啟學習頁後既有續答流程正常重建無效資料，並非還原任意清除有效答案。
- 修正 W05E 測試為有效合成作答，重新單獨執行 W05E 320/390/1440px 全通過：下載內容、預覽/取消/Escape、錯型別阻擋、quota 保留原主題/頁面、外來專案 ID 忽略、本機第二專案保持、reload、IndexedDB/工作台/G18/有效續答 ID/答案/簽章保留、無水平溢出。計時秒數可正常變動，不以位元組不變誤判。
- 最後單獨 production-browser 亦通過正式 v1.7.16 及 PDF worker 匯入。各套流程已覆蓋完成，但修正後未重跑整個串接命令，不把首輪退出碼寫為成功。
- 僅合成資料；未進行真實題庫、實體手機/iOS Safari 或全站螢幕閱讀器全面驗收。

## 套用與回復
KDL-v1.7.16-from-v1.7.15-W05E.zip 僅適用完整 v1.7.15；不可直接套 v1.7.7/遠端 v1.7.2/D 槽 v1.7.5。先保留完整程式及瀏覽器資料，再依相對路徑和 manifest 核對，由使用者自行發布。
回復程式最簡單為改用未修改的 work/kdl-v1715-w05d。若已套用，取回原 AGENTS、package/lock、App、tests/build-browser、MASTER_PLAN、W05_BACKUP_CONTRACT；移出新增 PreferencesBackupControls、preferencesBackup、preferences-backup.test、w05e-browser、W05_ACCEPTANCE 及本文件，再依 lockfile 安裝建置。不清除 IndexedDB/LocalStorage。
資料回復：還原前先匯出主題/導覽備份，撤回時重新匯入。程式回復不會復原已保存的偏好；key/schema 相容舊版。此備份不含專案選擇與工具資料。

## 下一步
W05 驗收缺口見 W05_ACCEPTANCE.md。下一個最小範圍是全站偏好接入共用設定儲存介面，保持既有 key/payload/警告/部分更新語意，補契約回歸；再處理 G18 adapter、升版/no-op/未知版本保留及失敗回復矩陣。現階段無需為結案硬搬資料。
統一備份中心為 W07，不在本批提前宣稱完成。W05/Phase 0 未整體結案，App 延後，摩斯電碼只記錄；不部署、不改正式金流、不加授權後門、不接未核准後端/AI。
