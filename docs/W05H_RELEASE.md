# v1.7.19｜W05H 同格式升版與失敗回復驗收

日期：2026-11-25。基線 work/kdl-v1718-w05g v1.7.18，修改前 171/171 單元測試通過。新獨立副本 work/kdl-v1719-w05h，原副本及 D 槽不變。未重新查核 GitHub/正式站，不宣稱已同步；未提交、推送或部署。

## 改善與差異
- 新增 tests/storage-compatibility.test.mjs，工作台/全站偏好/G18 共 15 項合成矩陣案例：原值保留、無資料/損壞/不支援輸入、單 key 寫入失敗、重試及其他 key 隔離、修改前備份回復、未知備份版本阻擋。
- 新增 STORAGE_VERSION_POLICY.md，明定本次 v1.7.18→v1.7.19 格式相同，啟動只讀、不做遷移；測試是舊格式 fixture，不是舊程式二進位交叉驗證。
- 明示全站偏好沒有 payload version，不能冒稱有未來格式偵測；G18/工作台回傳資料整理與儲存原字串不變的區別亦記錄。
- 更新 W05 驗收清單與企劃。只改測試/文件/版本，src 完全不變，頁尾由 package 自動顯示 1.7.19。

## 測試
- npm ci --offline --no-audit --no-fund --cache ../kdl-v176-npm-cache：成功，140 packages；esbuild 未核准腳本提示仍在，未放寬腳本。
- npm test：186/186，較基線增加 15 項矩陣測試。
- npm run build：成功，主 JS 716.27 kB / gzip 214.70 kB，仍有 >500 kB 提示。
- npm run dev -- --host 127.0.0.1：成功，驗證後停止。npm run test:browser：Chromium 啟動權限失敗，不能列為通過。
- npm run test:browser:build：隔離 Chromium 1255 全串接退出 0；原五套學習、W01–W04、W05B–E、W05G、正式 v1.7.19/PDF worker 全通過，含 320/390/1440px。
- 僅合成資料，未使用真實題庫。沒有真實資料格式轉換，也未模擬斷電/磁碟毀損/瀏覽器崩潰，不將同步 quota 失敗說成完整中斷回滾。

## 套用與回復
KDL-v1.7.19-from-v1.7.18-W05H.zip 僅適用完整 v1.7.18；不能直接套遠端 v1.7.2、v1.7.7 或 D 槽 v1.7.5。先保留完整程式與瀏覽器資料，按相對路徑/manifest 核對，由使用者自行發布。
回復程式可改用保留的 work/kdl-v1718-w05g。若已套包，還原 AGENTS、package/lock、MASTER_PLAN、W05_ACCEPTANCE，移出新增 storage-compatibility.test、STORAGE_VERSION_POLICY 與本文件，再依 lockfile 安裝建置。不清除 IndexedDB/LocalStorage。此批 src 不變，無遷移或新增持久資料；使用者明確儲存造成的配置變化需用先前對應備份回復。

## 結論、限制與下一步
目前格式下的 W05 共用設定接入與 no-op/失敗/配置回復合約已具自動測試證據。這是技術範圍結果，不代表產品或人工全面驗收。未來 schema 轉換須依新策略另列來源/目標與中斷/重試/回復測試，不預先標為完成。不承諾跨儲存原子性、多分頁衝突合併或全工具備份。
下一步返回 Phase 0 缺口盤點，優先找能用合成資料重現的解析或操作問題，再列具體最小修復清單。實體手機/iOS Safari、完整無障礙與內容人工驗收仍待證據；W06/W07 不因本批自動啟動。App 延後，摩斯電碼只記錄；不改金流/授權、不接後端/AI、不部署、不任意提交。
