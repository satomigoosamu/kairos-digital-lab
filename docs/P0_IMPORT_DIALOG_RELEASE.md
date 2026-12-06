# v1.7.21｜Phase 0 匯入抽屜鍵盤與焦點修復

日期：2026-11-25。基線 work/kdl-v1720-phase0 v1.7.20，修改前 npm test 189/189 通過；獨立副本 work/kdl-v1721-phase0。原副本/D 槽不變，未提交、推送或部署。本批未重查 GitHub/正式站，不宣稱同步。

## 重現與改善
- 新增瀏覽器測試先載入 v1.7.20 建置，在 dialog 語意定位處失敗，重現原自製 overlay 無可辨識對話框。
- 改用原生 showModal dialog 與標題關聯，保留全高右側抽屜及黑金/暖紙白設計。原生 modal 使背景 inert，開啟先聚焦關閉按鈕。
- 單靠原生 dialog 的 Tab 末端循環曾使焦點暫離抽屜，測試失敗後補首尾 Tab/Shift+Tab 包覆；只處理 Tab，不攔截其他按鍵。可關閉時 Escape 走既有關閉/重設流程。
- 解析/儲存中關閉按鈕停用、aria-busy=true，Escape 被阻擋；保留 parseLock 與原儲存成功才關閉原則。解析/儲存結束才可關閉。
- 開啟時鎖背景捲動，清理時恢復原值。關閉後原觸發按鈕仍存在才返回焦點；建立成功後原空狀態按鈕可能已移除，不將此情況說成必然可返回不存在的按鈕。
- 不改解析器、資料格式、金流、授權或 API，沒有測試控制碼進入 src。測試中的延遲 File.text / IndexedDB commit callback 僅位於測試檔，用合成資料製造 busy 期間。

## 驗證
- npm ci --offline --no-audit --no-fund --cache ../kdl-v176-npm-cache：成功安裝 140 packages；esbuild 未核准腳本提示保留，未放寬腳本。
- npm test：189/189；本次新增瀏覽器流程，未虛增單元測試數量。
- npm run build：成功，主 JS 717.47 kB / gzip 215.11 kB，CSS 43.62 kB / gzip 8.23 kB，>500 kB 提示仍在。
- npm run dev -- --host 127.0.0.1：成功，驗證後停止。npm run test:browser：Chromium 權限啟動失敗，不列通過。
- npm run test:browser:build：隔離 Chromium 1255 完整串接退出 0，既有學習/W01–W04/W05 各套/BOM、新匯入抽屜及正式 v1.7.21/PDF worker 全通過。
- 新測試 320/390/1440px：Enter 開啟、關閉按鈕初始焦點、16 次 Tab 與 Shift+Tab 不離開抽屜、Escape/關閉按鈕返回原焦點、延遲解析/儲存中禁關閉、成功建立。390px 深色抽屜截圖目視確認。
- 僅合成資料；未做完整螢幕閱讀器、實體手機/iOS Safari 或真實題庫內容驗收。原生 dialog 支援受實際瀏覽器版本影響，未新增舊瀏覽器 polyfill。焦點包覆目前針對抽屜已有可見可操作控制項，不宣稱通用元件庫。

## 套用與回復
KDL-v1.7.21-from-v1.7.20-Phase0-Import-Dialog.zip 僅適用完整 v1.7.20；不可直接套至遠端 v1.7.2、v1.7.7 或 D 槽 v1.7.5。先保留完整程式與瀏覽器資料，依 ZIP 相對路徑及 manifest 核對，由使用者自行發布。
程式回復最簡單為改用未修改的 work/kdl-v1720-phase0；若已套包，取回原 AGENTS、package/lock、ImportDrawer、tests/build-browser、MASTER_PLAN、PHASE0_GAPS，移出新增 p0-import-dialog-browser 與本文件，再依 lockfile 安裝建置。不清除 IndexedDB/LocalStorage；無資料遷移，程式回復不刪除已建立專案。

## 下一步
依 PHASE0_GAPS 核對 PDF/純文字解析的合成支援/阻擋矩陣，優先重現未提示漏題或錯誤可建立狀態後局部修復。全站無障礙、實體平台與內容人工驗收仍未完成，Phase 0 未結案。App 延後、摩斯電碼只記錄；不用真實題庫、不接後端/AI、不更動正式金流/授權、不部署、不任意提交。
