# v1.7.23 候選｜無表頭多欄 PDF 保守阻擋

日期：2026-12-06。來源為 work/kdl-v1722-phase0 的 SHA manifest 核對副本；已套用/已發布版本仍未知。本批只修改新的隔離候選，不修改原 v1.7.22、v1.7.7 或遠端。未提交、推送、部署，不變更正式金流、授權、題庫上限、資料 key/schema 或後端。

## 問題與修補
合成兩欄錯開題目可重現左欄選項續行接入右欄題目，blocked=false、warnings=[] 且可建立並儲存。新增瀏覽器回歸在原程式先失敗，訊息為 two-column-staggered: unreliable columns must be blocked，false !== true。
新增純函式 pdfLayoutGuard.js；在 PDF transport 的既有 spatial parser 回 null 後、文字 fallback 前檢查座標。若有明顯空白 gutter、雙側題號 anchor 與垂直範圍重疊，回傳無候選題、blocked=true 與頁碼/替代格式提示。避免把有疑慮的猜測放進可建立預覽，不自動重排、不推測答案。既有有表頭表格優先路徑不改；文字/JSON 解析規則不改。
package/lock/AGENTS 同步 1.7.23，頁尾由 package 讀取；不新增依賴。標準 browser 與 build-browser runner 均納入新案例。

## 驗證結果
- npm ci --ignore-scripts --offline --no-audit --no-fund（明確絕對快取路徑）：exit 0，140 packages。未執行安裝 lifecycle，不能冒充預設安裝驗收。
- npm test：212/212，fail/skipped/cancelled 0；比來源新增 10 項座標 guard 測試。
- npm run build：exit 0；主 JS 718.69 kB/gzip 215.61 kB。>500 kB 警告保留，PDF worker 約 1,375.84 kB，未做效能全面驗收。
- npm run test:browser:build：完整串接 19 支腳本 exit 0，含新 columns 流程及正式 v1.7.23 頁尾/PDF worker。
- 6 份合成 PDF：錯開雙欄/交換 content 順序/對齊雙欄皆阻擋且有第 1 頁診斷；單欄/縮排續行/獨立完整單行精確保留。有效 JSON 預覽換成不可靠 PDF 後建立停用；既有合成 IndexedDB 專案及 localStorage 續答原值保持。320/390/1440px 無水平溢出；390px 阻擋畫面已目視。
- 不使用真實題庫或日常瀏覽器 profile。測試注入與 adapter 僅在 tests，沒有產品測試後門。

## 驗證界線與風險
這是限定情境的保守偵測，不是通用多欄閱讀器。跨欄大標題/頁尾/寬文字可連接 gutter 而造成漏判；不同題號寫法、異常座標/字型/緊密欄位亦未保證。極寬縮排可能被保守阻擋。未聲稱所有未知版面或真實題庫全面安全。
本次建置回歸使用既有 Playwright route/明確 source adapter；不是標準 localhost dev-mode、真實 HTTP headers、Safari/Firefox 或實體手機驗收。此前 localhost 受環境阻擋，本輪未把它列通過。未重作最新 advisory/Git 全歷史秘密查核；前輪未完成狀態保留。
未提供跨欄自動修正，也未擴充 OCR。原 UI 的通用「未識別可靠題目」前綴仍在，後接具體多欄/頁碼原因與單欄/JSON 替代指引。

## 交付與回復
只提供審查候選差異與證據，不當作可直接覆蓋未知已套用版本的發布更新包。下一步先確認使用者實際使用的完整來源，再核對與本來源 manifest 的差異後另產可套用增量。不得直接套至遠端 v1.7.2 或 v1.7.7。
原始 v1.7.22 不變；不採用候選即可回復。若未來確認基線後採用，程式回復應使用預先保留的完整 v1.7.22 副本及其 lockfile，不清除 IndexedDB/localStorage；無資料格式遷移。
Phase 0、任意 PDF 支援、真實內容與實體平台驗收仍未結案。
