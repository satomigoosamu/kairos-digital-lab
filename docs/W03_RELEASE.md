# W03 模組中心｜v1.7.10

日期：2026-11-25；接續本機 v1.7.9（未提交），Git 基底仍為 593b94c。版本及 lockfile 同步 1.7.10。未推送部署，D 槽舊副本未變更。

## 變更與邊界

新增 ModuleCenter 與 moduleCatalog 純搜尋函式／共用描述，支援六大分類、數量、中文英文／G 編號／全形搜尋、多關鍵字交集、分類交集、清除與空狀態。工作台新增瀏覽模組中心按鈕，公開描述改為共用來源。App 多一個 catalog 入口，仍沿用 Registry 直達子工具。

只顯示已實作的 7 個 workspace 工具；行政及文件分類目前為 0。FAQ 仍為共用頁尾入口。未新增工具能力或付費功能。搜尋不讀取或傳送題庫及使用者輸入內容，未新增儲存 key，搜尋／分類離開頁面後重設。現有 activeDomain 偏好可記住 catalog，舊版遇到未知頁面回退既有預設。

工作台常用偏好、題庫上限 2、原有資料 key/schema、G18、番茄鐘持續掛載、贊助與回饋不變。無新套件、不加前端解鎖、不接 API。Phase 0 未因本批而整體結案；App 延後。

## 驗證

- npm ci --offline --no-audit --no-fund：成功，140 packages；未新增套件或放寬安裝腳本。
- npm test：136/136 通過，包括 4 項新增搜尋合約測試。
- npm run build：成功；主 JS 695.90 kB / gzip 207.88 kB，既有 >500 kB 警告保留。
- npm run test:browser:build：隔離 Chromium 1255，Playwright route 供應本批 dist。原有五組學習回歸、W01、W02、W03 及 production PDF worker 均通過。未將環境受限的 localhost 正常指令冒稱通過。
- W03 於 320/390/1440px 驗證全部工具、分類篩選、全形 Prompt、PDF／G17／timer 搜尋、條件交集、清除、無結果、空分類、直達 Prompt／計算機／番茄鐘、番茄鐘切頁不中斷、鍵盤輸入、重新整理、主題與寬度。
- W02 回歸仍驗證常用設定與兩個合成題庫專案保留。W03 瀏覽不寫工作台偏好。
- 已目視檢查桌面淺色截圖。實體手機、螢幕閱讀器與真實題庫全面驗收不在本輪證據範圍；測試資料均為合成。

## 套用

KDL-v1.7.10-from-v1.7.9-W03.zip 僅適用已套 W02 v1.7.9 的完整專案。
KDL-v1.7.10-from-v1.7.7-W01-W03.zip 適用完整 v1.7.7 / 593b94c，累計包含 W01–W03。

均不可直接套到 D 槽 v1.7.5 或遠端 v1.7.2。先保存完整程式副本，在另一目錄核對套用；使用者自行發布。

## 回復

保留 v1.7.9 完整副本。若撤回 W03，從副本還原 AGENTS、package／lockfile、App、Workbench、MASTER_PLAN 與 tests/build-browser；移出新增 ModuleCenter.jsx、moduleCatalog.js、catalog.test.mjs、w03-browser.mjs 及此紀錄，再安裝依賴並重新建置。

不清除任何 IndexedDB／LocalStorage；沒有資料遷移。回到 v1.7.9 後若 activeDomain=catalog，舊版會安全使用預設學習入口。既存 W00_WORKBENCH_SPEC.md 不在本批包內，也未更動。

## 下一步

W04：新增移除管理、顯式排序、職業預設與重設流程；不把本次搜尋分類列為 W04 已完成。W05 再統一偏好儲存、遷移及備份契約。繼續維持本機優先、免費核心、工作區 2 個、不部署。
