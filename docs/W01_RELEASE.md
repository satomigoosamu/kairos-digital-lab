# W01 註冊中心｜v1.7.8

日期：2026-11-25。基線 v1.7.7 / 593b94c61e2c3116a9892a3aeaa63b64843afc75。使用者授權重建現有功能總表、納入計畫並開始下一步；本批完成 W01 最小範圍。未提交、推送或部署。

## 變更

- docs/MASTER_PLAN.md 保留使用者提供的 V2.1 原文，新增第十二節執行增補、8 個可開啟模組與學習子功能總表，解決舊 G 表缺失阻塞。不冒稱未提供的歷史 G 規格已完成。
- src/registry/moduleRegistry.js 定義六大分類、穩定模組 ID、歷史 G 編號、舊入口、掛載生命週期及儲存／備份範圍；啟動驗證 ID、分類與入口衝突。
- src/registry/moduleComponents.jsx 分離元件映射與純資料，提供既有導覽及工具 adapter。
- App 改讀 Registry；學習 CRUD、所有儲存 key/schema、預設選單、G17 hidden 持續掛載與說明 dialog 保持原行為。
- package / lockfile 同步 1.7.8，頁尾由 package 讀取版本。AGENTS 版本提示同步。
- 不新增付費資源、前端解鎖、資料遷移、模組啟用偏好或新套件。

## 本輪驗證

- npm ci --offline --no-audit --no-fund：一般權限第一次 EPERM；較高權限重試成功，140 packages。本次未新增依賴。npm 提示 esbuild install script 尚未核准；現有平台二進位可建置，未為此放寬腳本批准。
- npm test：127/127 通過，其中 4 項 Registry 合約測試。全部題庫案例為合成資料。
- npm run build：成功；主 JS 685.17 kB，gzip 204.44 kB；仍有 >500 kB 警告，沒有為消除警告擴大重構。
- npm run test:browser：環境權限／localhost 連線限制阻擋；不能列為原命令通過。
- npm run test:browser:build：較高權限下通過。隔離 Chromium 1255 直接由 Playwright route 供應本次 dist 檔案；來源模組僅作原有測試 adapter，測試不接觸真實瀏覽器資料。測試專用伺服 helper 不進入 src 或正式建置。
- 建置瀏覽器回歸涵蓋原有五套（PDF、Phase 0、v171、v172、P0-02），新增 W01 及 production PDF worker 檢查。
- W01 涵蓋 320/390/1440px 入口、FAQ Escape／焦點回復、G17 切頁持續、計算與除零、Prompt 深淺色、G18 舊設定切頁與重整相容。未做全站螢幕閱讀器認證或實體 iOS 驗證。
- 未接觸真實題庫或企業機密；不將自動測試寫成實際題庫全面驗收。

## 重現

一般環境：npm ci → npm test → npm run build；啟動 npm run dev -- --host 127.0.0.1 後，執行 npm run test:browser。

若環境限制 localhost，可在建置後執行 npm run test:browser:build。如 Playwright 的預設 Chromium 不可用，可設定 BROWSER_EXE 指向既有隔離測試瀏覽器；本輪使用 C:\Users\user\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe。

## 套用與回復

增量 ZIP 僅適用 v1.7.7 / 593b94c 完整專案，不能直接套到 D 槽 v1.7.5 或遠端 v1.7.2。先保留完整程式副本、學習 JSON 備份及 G18 設定副本；解壓到另一份基線工作目錄核對後套用，使用者自行發布。

回復：從 593b94c 取回 AGENTS.md、package.json、package-lock.json、src/App.jsx；將本批新增的 src/registry、tests/registry.test.mjs、tests/w01-browser.mjs、tests/build-browser.mjs、tests/helpers/serve-build.cjs 及 docs/MASTER_PLAN.md、docs/W01_RELEASE.md 移至保留副本，再安裝基線依賴並重新建置。不清除瀏覽器 IndexedDB／LocalStorage；既存 W00_WORKBENCH_SPEC.md 不在本批變更內。

## 技能來源與使用紀錄

沿用 W00 讀取並評估的技能，未安裝或執行外部安裝腳本：

- https://github.com/vercel-labs/agent-skills/tree/main/skills/composition-patterns ：純資料／元件入口分離；不套 React 19 專屬 API。
- https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices ：評估載入成本，本批保留現有載入，不引入 Next.js。
- https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines ：入口及鍵盤回歸；既有無障礙缺口另列後續，不宣稱全面合規。
- https://github.com/anthropics/skills/tree/main/skills/frontend-design ：保留既有暖紙白／黑金、字型與版面，不做模板式改版。

## 下一步

W02 個人化工作台尚未實作；之後依序 W03–W05。Phase 0／Beta 仍按計畫驗收，不因本批通過而自動結案。App 延後至網頁穩定後；本批不推送、不部署。
