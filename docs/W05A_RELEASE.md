# v1.7.12｜W05 第一小批：共用設定儲存介面

日期：2026-11-25。只完成 W05 的單 key JSON 設定介面與工作台接入；W05 整體未完成，Phase 0 未結案。

## 核對基線與確切停點
- 最新可存取企劃：docs/MASTER_PLAN.md V2.1 與第十二至十五節增補；最後停點為 W04 v1.7.11，下一項 W05。
- 引用聊天 6b06b77f-49ec-83e8-9ed6-d31afa16b726 僅含「用量恢復了，繼續開發KDL」，沒有其他開發或驗收證據。
- 本機 work/kdl-v176-clean：HEAD 593b94c61e2c3116a9892a3aeaa63b64843afc75，提交版本 v1.7.7；工作樹 package/lock 為 v1.7.11，W01–W04 為未提交修改與新增檔案。不是乾淨 v1.7.7。
- GitHub connector 本輪讀取 main：844ffc4cb2f5d240dfba32bddac2333aa6be0153、package v1.7.2。遠端 https://github.com/satomigoosamu/kairos-digital-lab 。本機 HEAD 相較該提交多 2 個提交；未推送。本機 git ls-remote 因 DNS 失敗，改由 connector 查核；未檢查正式站部署內容。
- D:/Kairos Digita Lab/kairos-digital-lab：723fd22、v1.7.5；有未追蹤 dist/assets/index-Dal-0iA4.js，未更動。
- work/kdl-v177-verify 是無 .git 的驗證副本，不作提交來源。
- 本次獨立工作副本 work/kdl-v1712-w05，複製 W04 原始檔後修改；未覆寫上述來源，未建立提交。

## 模組整合與驗收盤點
| 模組 | 可核對實作 | 本輪驗證與限制 |
|---|---|---|
| G11–G12 | HelpCenterWorkspace / helpCenterData；頁尾 dialog | FAQ 開啟、Escape、焦點回復回歸通過；未取得歷史完整需求的人工驗收 |
| G17 | FocusTimer / focusTimerCore；頂端及工作台 | 切頁持續計時通過，重新整理重置；非背景通知或實體手機全面認證 |
| G18 | EngineeringConverter、conversionCore、converterStorage | 入口、換算與本機設定保存回歸通過；工程專業適用性仍依使用情境審核 |
| G19 | BasicCalculator / calculatorCore | 基礎計算、除零通過；不代表完整工程公式庫完成 |
| G20 | PromptBuilder / prompt.mjs | 入口、範本與深淺色回歸通過；本機文字工具，無 AI API |

593b94c 的 RELEASE-v1.7.7.md 記載整合來源與歷史核心測試；本輪未重新執行各獨立來源包的 145 項測試，不將歷史成績當本輪成績。整合存在與完整人工驗收分開記錄。

## 改善清單與差異
1. 新增 createVersionedStorage：注入 storage，統一 JSON 讀取、正規化、預設、狀態與單次寫入。
2. 工作台沿用原公開 load/save 介面、原警告、kairos_workbench_v1 / version 1 / pinnedModuleIds。讀取不遷移、不覆寫；使用者明確儲存仍可取代設定，與 W04 相同。
3. 新增四項失敗情境測試：壞資料/未知版本原值保留、獨立預設及舊資料相容、驗證/序列化先於寫入、quota/拒絕讀取。
4. package/lock 與 AGENTS 版本提示升至 1.7.12；畫面維持既有設計，僅頁尾版本隨 package 更新。

## 本輪測試
- 修改前 npm test：140/140。
- npm ci --offline --no-audit --no-fund：預設快取缺套件失敗；指定既有 --cache ../kdl-v176-npm-cache 後成功安裝 140 packages。未核准額外安裝腳本；esbuild 有未核准腳本提示，建置可正常執行。
- 修改後 npm test：144/144。
- npm run build：成功；主 JS 700.50 kB / gzip 209.22 kB，仍有 >500 kB 提示。
- npm run dev -- --host 127.0.0.1：成功啟動。npm run test:browser：Chromium 權限啟動失敗，不能列為通過。
- npm run test:browser:build：以隔離 Chromium 1255 通過原五組學習回歸、W01–W04 與 production PDF worker。320/390/1440px 入口、鍵盤、排序、預設、壞設定與 quota、兩專案/G18 保留、番茄鐘持續均通過。
- 只用合成資料；未進行真實題庫、實體 iOS Safari、全站螢幕閱讀器或模組完整人工驗收。

## 設計與技能查核
已依 Find Skills 流程先查可用技能與本機技能，未找到已安裝的 UI UX 去 AI 味專用技能。重新閱讀 Anthropic frontend-design 原文：https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md 。採用以使用者既定品牌為優先、避免無意義裝飾與模板詞的原則；此批無 UI 改版，保留暖紙白/黑金、字型、導覽與贊助入口。未安裝技能或執行外部腳本。

## 套用、限制與回復
增量包只適用已具備 W04 v1.7.11 的完整專案，不可直接套到 v1.7.7、D 槽 v1.7.5 或遠端 v1.7.2。先保留完整 v1.7.11 程式副本及瀏覽器資料備份，再核對 manifest 與相對路徑；由使用者自行決定發布。
回復最簡單為改用未修改的 work/kdl-v176-clean。若已套包，從套用前副本取回 AGENTS、package/lock、workbenchPreferences 與 MASTER_PLAN，移出新增 versionedStorage、versioned-storage.test 與本文件，再依 lockfile 安裝建置。不清除 IndexedDB/LocalStorage。無 schema 變更，舊版仍可讀相同工作台資料。
不含題庫/偏好整合備份、不執行跨 key 或 IndexedDB 遷移、不宣稱全工具備份或跨儲存交易原子性。設定介面只接入工作台；G18、學習偏好維持舊介面。

## 下一步
W05 下一小批先定義各資料所有權及版本化備份契約，設計驗證/預覽/確認/失敗回復，再逐一接入偏好。避免跨 LocalStorage 與 IndexedDB 的偽原子還原。Phase 0 持續盤點解析限制與人工驗收；不接真實題庫作自動測試。App 延後，摩斯電碼只保留 MODULE_BACKLOG，不開發。未部署、未推送、未更動正式金流、未加授權後門、未接後端或 AI。
