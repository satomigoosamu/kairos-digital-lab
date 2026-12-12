import { lazy } from 'react';
import { GraduationCap, Wrench, Cpu, Timer } from 'lucide-react';
import StudyWorkspace from '../modules/study/StudyWorkspace';
import EngineeringWorkspace from '../modules/engineering/EngineeringWorkspace';
import EngineeringConverter from '../modules/converter/EngineeringConverter';
import BasicCalculator from '../modules/calculator/BasicCalculator';
import AiToolsWorkspace from '../modules/ai/AiToolsWorkspace';
import FocusTimer from '../modules/focus/FocusTimer';
import HelpCenterWorkspace from '../modules/help/HelpCenterWorkspace';
import { MODULES, NAVIGATION, getModule, modulesForDomain } from './moduleRegistry';

const components = Object.freeze({
  study: StudyWorkspace, 'morse-lab': lazy(() => import('../modules/morse/MorseWorkspace')), 'engineering-legacy': EngineeringWorkspace,
  'g18-converter': EngineeringConverter, 'g19-calculator': BasicCalculator,
  'ai-question-bank': AiToolsWorkspace,
  'g17-focus': FocusTimer, 'help-center': HelpCenterWorkspace,
  'text-lab': lazy(() => import('../modules/text/TextWorkspace')),
  tarot: lazy(() => import('../modules/tarot/TarotWorkspace')),
  organizer: lazy(() => import('../modules/organizer/OrganizerWorkspace')),
  'document-tools': lazy(() => import('../modules/documentTools/DocumentToolsWorkspace')),
  'business-interest': lazy(() => import('../modules/business/InterestWorkspace')),
  'business-fee': lazy(() => import('../modules/business/FeeWorkspace')),
  'business-offer': lazy(() => import('../modules/business/OfferWorkspace')),
  'business-margin': lazy(() => import('../modules/business/MarginWorkspace')),
  'qr-maker': lazy(() => import('../modules/qr/QrWorkspace')),
  'pdf-pages': lazy(() => import('../modules/pdfPages/PdfPagesWorkspace')),
  'pdf-image': lazy(() => import('../modules/pdfImage/PdfImageWorkspace')),
  'pdf-compress': lazy(() => import('../modules/pdfCompress/PdfCompressWorkspace')),
  'image-compress': lazy(() => import('../modules/imageCompress/ImageCompressWorkspace')),
  'image-pdf': lazy(() => import('../modules/imagePdf/ImagePdfWorkspace')),
  'sheet-tools': lazy(() => import('../modules/sheetTools/SheetToolsWorkspace')),
});
const icons = { study: GraduationCap, engineering: Wrench, ai: Cpu, focus: Timer };
export const DOMAINS = NAVIGATION.map(n => ({ ...n, icon: icons[n.id] }));
export function getModuleComponent(id) {
  if (!getModule(id) || !components[id]) throw new Error(`Unknown module: ${id}`);
  return components[id];
}
for (const m of MODULES) if (!m.staticPage) getModuleComponent(m.id);
export const toolsForDomain = domain => modulesForDomain(domain).filter(m => !m.staticPage).map(m => ({
  id: m.legacyEntry.toolId, moduleId: m.id, label: m.label, Component: getModuleComponent(m.id),
}));
