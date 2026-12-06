import React, { useId, useRef, useState } from 'react';
import { FIELDS, emptyFields, buildPrompt, copyPrompt } from './prompt.mjs';
import './prompt-builder.css';

export default function PromptBuilder({ theme = 'light' }) {
  const id = useId();
  const [fields, setFields] = useState(emptyFields);
  const [feedback, setFeedback] = useState(null);
  const [copying, setCopying] = useState(false);
  const output = useRef(null);
  const pending = useRef(false);
  const { ready, text } = buildPrompt(fields);
  const currentFeedback = feedback?.text === text ? feedback : null;
  async function handleCopy() {
    if (pending.current || !ready) return;
    pending.current = true;
    setCopying(true);
    setFeedback(null);
    const snapshot = text;
    let result;
    try { result = await copyPrompt(fields, navigator.clipboard); }
    catch { result = { ok: false }; }
    finally { pending.current = false; setCopying(false); }
    setFeedback({ text: snapshot, ok: result.ok });
  }
  return (
    <section className="g20" data-theme={theme === 'dark' ? 'dark' : 'light'} aria-labelledby={`${id}-title`}>
      <header className="g20-header">
        <h2 id={`${id}-title`}>AI Prompt 範本產生器</h2>
        <p>整理你的需求，組合成可直接貼到 AI 工具的指令。</p>
        <p className="g20-local">僅在目前頁面處理文字，不會自動保存或傳送內容。</p>
      </header>
      <div className="g20-workspace grid min-w-0">
        <div className="g20-editor min-w-0">
          <h3>編輯指令</h3>
          {FIELDS.map(({ key, label, placeholder, rows }) => (
            <div className="g20-field" key={key}>
              <label htmlFor={`${id}-${key}`}>{label} <span className="g20-hint">{key === 'task' ? '必填' : '選填'}</span></label>
              <textarea id={`${id}-${key}`} name={key} autoComplete="off" rows={rows} required={key === 'task'} value={fields[key]} placeholder={placeholder} onChange={(event) => { const value = event.target.value; setFeedback(null); setFields(prev => ({ ...prev, [key]: value })); }} />
            </div>
          ))}
        </div>
        <div className="g20-preview min-w-0">
          <div className="g20-preview-header flex items-center justify-between">
            <h3><label htmlFor={`${id}-output`}>Prompt 預覽</label></h3>
            <button type="button" className="g20-primary" disabled={!ready || copying} onClick={handleCopy}>{copying ? '複製中…' : '複製指令'}</button>
          </div>
          <p id={`${id}-hint`} className="g20-hint">{ready ? '預覽會隨輸入更新，空白欄位不會輸出。' : '請先填寫任務，才能複製完整指令。'}</p>
          <textarea id={`${id}-output`} ref={output} className="g20-output" rows={12} readOnly value={text} aria-describedby={`${id}-hint`} placeholder="填寫左側欄位後，指令會顯示在這裡。" spellCheck={false} />
          <div className="g20-feedback" role="status" aria-live="polite">
            {currentFeedback?.ok === true && '已複製指令。'}
            {currentFeedback?.ok === false && '無法存取剪貼簿，請選取文字並手動複製。'}
          </div>
          {currentFeedback?.ok === false && <button type="button" className="g20-secondary" onClick={() => { output.current?.focus(); output.current?.select(); }}>選取全部文字</button>}
          <p className="g20-hint">可貼到 ChatGPT、Claude、Gemini 等工具；送出前請確認內容不含機密資訊。</p>
        </div>
      </div>
    </section>
  );
}
