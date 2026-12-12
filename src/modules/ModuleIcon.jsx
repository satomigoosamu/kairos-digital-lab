import React from 'react';
import { Archive, Calculator, CalendarDays, CopyMinus, FileDiff, FileImage, Files, ImageDown, Landmark, ListChecks, MoonStar, NotebookPen, QrCode, Radio, ReceiptText, Ruler, ScanLine, Scale, Sheet, SlidersHorizontal, Sparkles, Tags, Timer } from 'lucide-react';
import { MODULE_DETAILS } from '../registry/moduleCatalog';

const presentation = new Map([
  ['tarot', [Sparkles]],
  ['zodiac', [MoonStar]],
  ['qr-maker', [QrCode, '文字或網址轉 QR Code。']],
  ['pdf-pages', [CopyMinus]],
  ['pdf-compress', [Archive, '縮小掃描版 PDF。']],
  ['pdf-image', [ScanLine, '選單頁或多頁 PDF 另存圖片。']],
  ['image-compress', [ImageDown]],
  ['image-pdf', [FileImage, '把多張圖片合成 PDF。']],
  ['sheet-tools', [Sheet, 'CSV 與 Excel 互轉。']],
  ['organizer', [CalendarDays, '寫備忘錄、排日曆和提醒。']],
  ['document-tools', [Files, '抽出 PDF 文字、統計字數。']],
  ['business-interest', [Landmark, '試算單利、複利與到期金額。']],
  ['business-fee', [ReceiptText, '算扣費後實收或反推售價。']],
  ['business-offer', [Tags, '看各方案每件和整組實付。']],
  ['business-margin', [Scale, '算單件毛利、加價率與打平銷量。']],
  ['text-lab', [FileDiff, '整理空白，或逐行比對兩段文字。']],
  ['study', [NotebookPen, '匯入題庫、練習和模擬考。']],
  ['morse-lab', [Radio, '練聽音、發報或轉換摩斯。']],
  ['engineering-legacy', [Ruler, '快速換算長度、面積、溫度等單位。']],
  ['g18-converter', [SlidersHorizontal, '收藏工程常用的換算組合。']],
  ['g19-calculator', [Calculator, '四則運算、括號與百分比。']],
  ['ai-question-bank', [ListChecks, '組合可複製的題庫整理指令。']],
  ['g17-focus', [Timer, '專注、休息，切換工具也能繼續計時。']],
]);

export function moduleDescription(moduleId) {
  return presentation.get(moduleId)?.[1] ?? MODULE_DETAILS[moduleId]?.description;
}

export default function ModuleIcon({ moduleId }) {
  const Icon = presentation.get(moduleId)?.[0];
  if (!Icon) return null;
  return <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[rgba(197,160,89,.15)] text-charcoal dark:text-gold">
    <Icon size={22} aria-hidden="true" focusable="false" data-module-icon={moduleId} />
  </span>;
}
