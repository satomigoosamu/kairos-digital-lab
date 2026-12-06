# W05 備份與回復契約（分批執行）

## 資料所有權與範圍
| 所有者 | 儲存 | 版本 | 備份與還原 |
|---|---|---|---|
| 學習專案 | IndexedDB KairosStudyLabDB_v2/exam_projects | DB 1 | 既有 kairos-backup/version 1；確認後單一交易取代專案，最多 2 個 |
| 學習續答 | localStorage kairos_session_v1:{projectId} | 1 | 不在下載備份；既有學習還原成功後清理舊續答，清理失敗另提示 |
| 全站偏好 | localStorage kairos_study_prefs_v3 | key v3 | 主題、分類、專案指標；尚未備份，還原時須驗證參照 |
| 工作台 | localStorage kairos_workbench_v1 | payload 1 | 本批 kairos-workbench-backup/version 1，單 key 替換 |
| G18 | localStorage kairos.g18.converter.v1 | 1 | 本批 kairos-converter-backup/version 1；換算釘選、快捷、歷史、精度；單 key 還原 |
| G17/G19/G20/原有換算與指令 | 記憶體 | 無持久 schema | 不在下載備份，不宣稱可回復草稿或計時狀態 |

## 工作台配置備份 v1
封套 format=kairos-workbench-backup、version=1、exportedAt=ISO 時間；workbench={version:1,pinnedModuleIds:[模組 ID]}。exportedAt 僅供記錄，不影響還原內容；不作時間可信性或授權證明。
只接受目前 Registry 的 workspace 模組；未知、重複、非字串及全站支援模組一律阻擋，不靜默丟失。允許空陣列，預覽明確說明為空工作台。額外欄位不導入，僅取允許的 version 與 pinnedModuleIds；檔案不能指定儲存 key 或執行程式碼。上限 256 KiB，讀檔前檢查 file.size、解析前檢查 UTF-8 位元組長度。

## 還原流程與失敗回復
1. 選檔並在記憶體驗證，不寫 storage；較舊非同步讀取與卸載後結果不得更新畫面。
2. 原生 dialog 預覽工具數量、名稱與順序，提醒先匯出；取消預設焦點，取消/Escape 不寫資料。
3. 確認後正規化與序列化，再單次 setItem 寫入工作台 key。失敗保留舊 storage 與畫面，顯示錯誤；成功後才更新 React 配置。
4. 不觸碰 IndexedDB、續答、G18、全站偏好。此介面不提供跨儲存原子性或多分頁衝突合併；同來源其他分頁的後續明確寫入仍可能覆蓋配置。
5. 使用者要撤回成功還原：選取先前匯出的工作台配置備份再次預覽確認。程式版本回復不自動回復配置。

## 版本與後續規則
本批不改 key/schema，無自動資料遷移。學習備份與工作台備份互不相容，錯檔阻擋並指向正確入口。不宣稱全工具備份。
下一批先處理 G18 專屬 schema 驗證及備份，再評估全站偏好；任何整合封套都須先驗證全部區塊、明示分別還原的範圍與結果。不得以 LocalStorage + IndexedDB 的連續寫入冒充單一交易；若新增 schema，須保留舊資料及明確回復路徑並測試失敗。全工具備份與資料遷移仍未完成。


## G18 換算配置備份 v1（v1.7.14）
封套 format=kairos-converter-backup、version=1、exportedAt，converter 為原 payload version 1，含 pinned/shortcuts/history/precision。常用類別不可未知或重複；快捷的類別/單位/壓力基準必須合法且不得重複。歷史最多 20 筆，逐筆驗證 raw 可換算、時間為有效非負時間戳；不刪除重複歷史（可能是不同操作），不截短或靜默跳過無效項目。精度限 2/4/6/8。只還原允許欄位，不導入任意 storage key 或授權。
匯出與讀入均限 256 KiB；讀檔前檢查 file.size，解析前檢查 UTF-8 位元組。使用者在個人化換算入口自行下載，歷史可能含工作數值，介面提醒自行保管；不自動上傳或同步。
預覽顯示類別順序、快捷/歷史數量及精度，不額外顯示歷史工作數值。取消/Escape 不變更；成功單次寫入原 key 後才更新畫面。現有 sanitize 對合法 payload 的欄位與順序保持一致；本批還原先經嚴格驗證，不依賴 sanitize 丟棄不合法資料。原有載入/一般編輯流程維持，仍可能整理舊損壞資料；不將它描述為新增的嚴格載入。
還原不改目前輸入、目前單位組合、題庫、續答、工作台或主題。不提供跨分頁衝突合併或跨儲存交易。回復成功還原須使用先前匯出的換算配置；程式回復不復原設定。未知版本整份阻擋、無自動遷移。
下一步處理全站偏好的 schema、導覽參照及失敗提示；跨儲存整合與遷移仍待後續決策及驗證。


## 全站偏好驗證（v1.7.15）
沿用 kairos_study_prefs_v3 舊 payload（無新增 version 欄位），不自動遷移。允許 darkMode:boolean、activeDomain:既有 study/engineering/ai/focus/workbench/catalog、activeTabId:null 或非空字串；缺少欄位採舊預設，額外欄位不導入。型別或導覽錯誤、壞 JSON/陣列/原始值一律採安全預設並提示，讀取不寫回原值。
activeTabId 的存在性仍於取得 IndexedDB 專案後檢查；不存在時顯示第一個專案或空狀態，不在載入時改寫偏好。專案 ID 是參照而非授權；不由字串建立新專案。
savePreferences 現在回傳布林結果；部分更新保留既有有效欄位，寫入前驗證，只存允許欄位。App 保留當頁最新偏好，quota 失敗後不阻止切頁/主題操作，顯示尚未儲存的範圍；下一次明確操作成功會一併保存該頁偏好並清除提示。不會自動覆寫壞資料，只有使用者明確偏好操作才可能取代。
全站偏好尚未新增下載備份入口；無跨分頁衝突合併或跨儲存交易。既有題庫 CRUD 與 schema 不變。


## 可攜式主題與導覽備份（v1.7.16）
封套 format=kairos-preferences-backup、version=1、exportedAt、preferences={darkMode:boolean,activeDomain:既有 ID}，兩欄都須明確合法，不用缺欄預設補出還原值。16 KiB 上限，檔案大小與 UTF-8 長度均驗證；未知版本與錯檔阻擋。
不匯出 activeTabId，不導入檔內專案參照或額外欄位。還原時以 App 的當前本機 activeTabId 寫入偏好，確保跨瀏覽器不切到陌生 ID。只保存主題與導覽，不能宣稱題庫或工具備份。
全站可收合入口，預覽主題/頁面，取消為預設焦點。取消/Escape 不寫；儲存失敗不改 React 主題/導覽；成功單次 setItem 後才套用並清除舊儲存提示。現有工具卸載行為照舊（切頁可能重置未保存草稿），G17 持續掛載。
不改 payload/key、無自動遷移；同來源多分頁衝突仍未解決。完整 W05 缺口見 W05_ACCEPTANCE.md，統一備份中心屬 W07。


## 全站偏好共用儲存接入（v1.7.17）
preferences.js 改以 createVersionedStorage 管理讀取、JSON、預設與單次寫入；外層仍負責 normalizePreferences、部分更新驗證/合併及原警告文字。共用介面名稱不代表舊偏好新增 payload version；key/payload/預設/錯誤提示不變。讀取不自動寫回、不遷移，明確操作才儲存。165 項單元測試與瀏覽器驗證見 W05F_RELEASE.md。G18 尚未接入，共用儲存與遷移仍未整體結案。


## G18 共用儲存接入（v1.7.18）
converterStorage.js 使用相同 createVersionedStorage 工廠建立讀/寫策略：讀取只接受 version 1，再沿用 sanitize；不支援版本產生 invalid 狀態，對應原版本不相容提示。壞 JSON/拒絕讀取為 unavailable，對應原讀取失敗提示。寫入仍以 sanitize 正規化，包含既有「明確儲存未知版本輸入會變成預設」行為；這不是自動遷移，也不是嚴格備份還原驗證。備份入口仍先用嚴格 validator 整份驗證。
缺資料採獨立預設；讀取不改原值。sanitize 的歷史上限/去重/無效項目處理不變。單 key setItem 失敗回 false，由既有 UI 顯示僅本頁變更；重試成功才持久化。原 key/schema、公式、UI、偏好/題庫引擎皆不變。測試與限制詳見 W05G_RELEASE.md。
