import { getModule } from './moduleRegistry.js';
import { CATALOG_SECTIONS, catalogSectionFor } from './catalogSections.mjs';
import { PDF_PAGE_MODES } from '../modules/pdfPages/pdfPageModes.mjs';

// Links carry allowlisted navigation IDs only, not file names, text or user data.
export function resolveDirectEntry(hash) {
  if (typeof hash !== 'string' || hash.length > 96) return null;
  if (hash === '#workbench') return { domain:'workbench' };
  if (hash === '#catalog') return { domain:'catalog' };
  const match = /^#(category|tool)\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/u.exec(hash);
  if (!match || match[0] !== hash) return null;
  const [,kind,id,mode] = match;
  if (kind === 'category') {
    return !mode && CATALOG_SECTIONS.some(section => section.id === id)
      ? { domain:'catalog', resume:{ sectionId:id } }
      : null;
  }
  const module = getModule(id);
  if (module?.surface !== 'workspace' || module.status !== 'implemented') return null;

  const pdfMode = id === 'pdf-pages' && PDF_PAGE_MODES.some(([valid]) => valid === mode) ? mode : undefined;
  const organizerView = id === 'organizer' ? (mode === 'calendar' ? 'calendar' : 'notes') : undefined;
  if (mode && !pdfMode && !(id === 'organizer' && mode === 'calendar')) return null;
  return { domain:module.legacyEntry.domain, ...(module.staticPage ? { staticPage:module.staticPage } : {}), launch:{
    ...module.legacyEntry, pdfMode,
    ...(organizerView ? { organizerView } : {}),
    catalogReturn:{ sectionId:catalogSectionFor(module.categoryId)?.id, resultId:id },
  } };
}
