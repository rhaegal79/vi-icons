/// <reference types="@figma/plugin-typings" />

interface FillModel {
  hasContainer: boolean;
  fillShapes: string[];
  cutoutStrokes: string[];
  cutoutFills: string[];
  externalStrokes: string[];
}

interface CatalogIcon {
  id: string;
  name: string;
  label: string;
  category: string;
  categoryTitle?: string;
  categoryLabel?: string;
  tags: string[];
  svgInner: string;
  fillModel: FillModel;
}

type VariantMode = 'stroke' | 'fill' | 'both';

interface SyncRequest {
  type: 'SYNC_EXISTING' | 'BUILD_MISSING' | 'SYNC_AND_BUILD';
  icons: CatalogIcon[];
  variant: VariantMode;
  strokeWidth: number;
  bindTokens: boolean;
  updateDescriptions: boolean;
  targetScope: 'icons-page' | 'current-page';
}

interface InsertRequest {
  type: 'INSERT_ICON';
  icon: CatalogIcon;
  variant: 'stroke' | 'fill';
  strokeWidth: number;
  size: number;
  bindTokens: boolean;
  asComponent: boolean;
}

interface InsertOtherAssetRequest {
  type: 'INSERT_OTHER_ASSET';
  collectionId: string;
  tokenPrefix: string;
  slug: string;
  label: string;
  variant: string;
  svg: string;
  width: number;
  height: number;
  targetSize: number;
  isMono: boolean;
  bindTokens: boolean;
  asComponent: boolean;
}

interface ScanRequest {
  type: 'SCAN_DOCUMENT';
  catalogNames: string[];
  targetScope: 'icons-page' | 'current-page';
}

type PluginMessage =
  | SyncRequest
  | InsertRequest
  | InsertOtherAssetRequest
  | ScanRequest
  | { type: 'RESIZE'; width: number; height: number };

interface DesignTokens {
  fgPrimary: Variable | null;
  bgPrimary: Variable | null;
  bgSecondary: Variable | null;
  borderPrimary: Variable | null;
  borderSecondary: Variable | null;
  textPrimary: Variable | null;
  textSecondary: Variable | null;
  textTertiary: Variable | null;
  radiusXl: Variable | null;
  spacingLg: Variable | null;
  spacingXl: Variable | null;
  spacing2xl: Variable | null;
}

interface LoadedFonts {
  title: FontName;
  medium: FontName;
  regular: FontName;
}

interface DesignTextStyles {
  sectionTitle: TextStyle | null;
  badgeCount: TextStyle | null;
  cardLabel: TextStyle | null;
}

const DEFAULT_FG: RGB = { r: 0.04, g: 0.04, b: 0.04 };
const FALLBACK_BG_PAGE: RGB = { r: 0.98, g: 0.98, b: 0.98 };
const FALLBACK_BG_CARD: RGB = { r: 1, g: 1, b: 1 };
const FALLBACK_BORDER: RGB = { r: 0.91, g: 0.91, b: 0.91 };
const FALLBACK_TEXT_PRIMARY: RGB = { r: 0.06, g: 0.06, b: 0.06 };
const FALLBACK_TEXT_SECONDARY: RGB = { r: 0.36, g: 0.36, b: 0.36 };
const FALLBACK_TEXT_TERTIARY: RGB = { r: 0.48, g: 0.48, b: 0.48 };

// Radius Rule constants: Outer R = Inner R + Padding
const CARD_RADIUS = 16;
const CARD_PADDING_V = 20;
const CARD_PADDING_H = 16;
const CARD_GAP = 12;
const SECTION_PADDING = 24;
const SECTION_RADIUS = CARD_RADIUS + SECTION_PADDING; // 16 + 24 = 40 (exact R Rule)
const OUTER_PADDING = 32;
const OUTER_RADIUS = SECTION_RADIUS + OUTER_PADDING; // 40 + 32 = 72 (or capped softly if preferred; exact R Rule = 72, or 48 on wrapper)

figma.showUI(__html__, { width: 440, height: 660, themeColors: false });

function getCategoryTitle(icon: CatalogIcon): string {
  const raw = icon.categoryTitle || icon.categoryLabel || icon.category || 'General';
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

async function loadSystemFonts(): Promise<LoadedFonts> {
  const tryLoad = async (candidates: FontName[]): Promise<FontName> => {
    for (const font of candidates) {
      try {
        await figma.loadFontAsync(font);
        return font;
      } catch {
        // try next
      }
    }
    const fallback: FontName = { family: 'Inter', style: 'Regular' };
    await figma.loadFontAsync(fallback);
    return fallback;
  };

  const title = await tryLoad([
    { family: 'Satoshi', style: 'Bold' },
    { family: 'Satoshi', style: 'SemiBold' },
    { family: 'Satoshi', style: 'Medium' },
    { family: 'Inter', style: 'Semi Bold' },
    { family: 'Inter', style: 'Bold' }
  ]);
  const medium = await tryLoad([
    { family: 'Satoshi', style: 'Medium' },
    { family: 'Satoshi', style: 'Regular' },
    { family: 'Inter', style: 'Medium' }
  ]);
  const regular = await tryLoad([
    { family: 'Satoshi', style: 'Regular' },
    { family: 'Inter', style: 'Regular' }
  ]);
  return { title, medium, regular };
}

async function discoverDesignTokens(): Promise<DesignTokens> {
  const findVar = (vars: Variable[], names: string[]): Variable | null => {
    for (const n of names) {
      const hit = vars.find((v) => v.name.toLowerCase() === n);
      if (hit) return hit;
    }
    return null;
  };

  let colorVars: Variable[] = [];
  let floatVars: Variable[] = [];
  try {
    colorVars = await figma.variables.getLocalVariablesAsync('COLOR');
    floatVars = await figma.variables.getLocalVariablesAsync('FLOAT');
  } catch {
    // non-variable file
  }

  return {
    fgPrimary: findVar(colorVars, [
      'colors/foreground/primary',
      'icon/primary',
      'colors/icon/primary',
      'foreground/primary',
      'colors/text/primary'
    ]),
    bgPrimary: findVar(colorVars, ['colors/background/primary', 'bg/primary']),
    bgSecondary: findVar(colorVars, ['colors/background/secondary', 'bg/secondary']),
    borderPrimary: findVar(colorVars, ['colors/border/primary', 'border/default']),
    borderSecondary: findVar(colorVars, ['colors/border/secondary', 'border/subtle']),
    textPrimary: findVar(colorVars, ['colors/text/primary', 'text/primary']),
    textSecondary: findVar(colorVars, ['colors/text/secondary', 'text/secondary']),
    textTertiary: findVar(colorVars, ['colors/text/tertiary', 'text/muted']),
    radiusXl: findVar(floatVars, ['radius/xl', 'radius/lg', 'radius/default']),
    spacingLg: findVar(floatVars, ['spacing/lg', 'space/sm']),
    spacingXl: findVar(floatVars, ['spacing/xl', 'space/md']),
    spacing2xl: findVar(floatVars, ['spacing/2xl', 'space/lg'])
  };
}

async function discoverTextStyles(): Promise<DesignTextStyles> {
  try {
    const styles = await figma.getLocalTextStylesAsync();
    const findStyle = (patterns: string[]): TextStyle | null => {
      for (const p of patterns) {
        const hit = styles.find((s) => s.name.toLowerCase().includes(p));
        if (hit) return hit;
      }
      return null;
    };
    return {
      sectionTitle: findStyle(['display/xs', 'text/xl', 'heading/sm', 'h3']),
      badgeCount: findStyle(['text/xs', 'text/sm']),
      cardLabel: findStyle(['text/xs', 'text/sm'])
    };
  } catch {
    return { sectionTitle: null, badgeCount: null, cardLabel: null };
  }
}

function makePaint(
  variable: Variable | null,
  fallback: RGB,
  bindTokens: boolean
): SolidPaint {
  const base: SolidPaint = { type: 'SOLID', color: fallback };
  if (bindTokens && variable) {
    return figma.variables.setBoundVariableForPaint(base, 'color', variable);
  }
  return base;
}

function bindNumberField(
  node: SceneNode,
  field: VariableBindableNodeField,
  variable: Variable | null,
  bindTokens: boolean
): void {
  if (!bindTokens || !variable) return;
  try {
    if ('setBoundVariable' in node) {
      node.setBoundVariable(field, variable);
    }
  } catch {
    // ignore unsupported bindings
  }
}

function getTargetPage(scope: 'icons-page' | 'current-page'): PageNode {
  if (scope === 'icons-page') {
    const iconsPage = figma.root.children.find(
      (p) => p.name.trim().toLowerCase() === 'icons'
    );
    if (iconsPage) return iconsPage;
  }
  return figma.currentPage;
}

function normalizeKey(str: string): string {
  return str.trim().toLowerCase();
}

function indexExistingComponents(page: PageNode): Map<string, ComponentNode> {
  const map = new Map<string, ComponentNode>();
  const comps = page.findAllWithCriteria({ types: ['COMPONENT'] });
  for (const comp of comps) {
    map.set(normalizeKey(comp.name), comp);
  }
  return map;
}

function findMatchingComponent(
  index: Map<string, ComponentNode>,
  icon: CatalogIcon,
  variant: 'stroke' | 'fill'
): ComponentNode | undefined {
  const prefix = variant === 'stroke' ? 'outline' : 'filled';
  const exact = `icon/${prefix}/${icon.category}/${icon.name}`;
  if (index.has(exact)) return index.get(exact);

  for (const [key, comp] of index.entries()) {
    if (key.startsWith(`icon/${prefix}/`) && key.endsWith(`/${icon.name}`)) {
      return comp;
    }
  }
  return undefined;
}

function wrapSvg(inner: string, attrs: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" ${attrs}>${inner}</svg>`;
}

function applyStrokeStyle(
  node: SceneNode,
  paint: SolidPaint,
  strokeWidth: number
): void {
  if ('fills' in node) node.fills = [];
  if ('strokes' in node) node.strokes = [paint];
  if ('strokeWeight' in node) node.strokeWeight = strokeWidth;
  if ('strokeCap' in node && node.strokeCap !== figma.mixed) node.strokeCap = 'ROUND';
  if ('strokeJoin' in node && node.strokeJoin !== figma.mixed) node.strokeJoin = 'ROUND';
  if ('constraints' in node) {
    node.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
  }
  if ('children' in node) {
    for (const child of node.children) {
      applyStrokeStyle(child, paint, strokeWidth);
    }
  }
}

function applyFillStyle(node: SceneNode, paint: SolidPaint): void {
  if ('fills' in node) node.fills = [paint];
  if ('strokes' in node) node.strokes = [];
  if ('constraints' in node) {
    node.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
  }
  if ('children' in node) {
    for (const child of node.children) {
      applyFillStyle(child, paint);
    }
  }
}

function populateIconContainer(
  container: ComponentNode | FrameNode,
  icon: CatalogIcon,
  variant: 'stroke' | 'fill',
  strokeWidth: number,
  paint: SolidPaint,
  scaleToSize?: number
): void {
  for (const child of [...container.children]) {
    child.remove();
  }

  container.resizeWithoutConstraints(24, 24);
  container.clipsContent = false;

  const fm = icon.fillModel;
  const useFillMode = variant === 'fill' && fm && fm.hasContainer && fm.fillShapes.length > 0;

  if (!useFillMode) {
    const svg = wrapSvg(
      icon.svgInner,
      `fill="none" stroke="#0A0A0A" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"`
    );
    const temp = figma.createNodeFromSvg(svg);
    for (const child of [...temp.children]) {
      container.appendChild(child);
      applyStrokeStyle(child, paint, strokeWidth);
    }
    temp.remove();
  } else {
    const fillSvg = wrapSvg(
      fm.fillShapes.join(' '),
      `fill="#0A0A0A" stroke="#0A0A0A" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round"`
    );
    const fillTemp = figma.createNodeFromSvg(fillSvg);
    const baseNodes: SceneNode[] = [];
    for (const child of [...fillTemp.children]) {
      container.appendChild(child);
      applyFillStyle(child, paint);
      baseNodes.push(child);
    }
    fillTemp.remove();

    const cutoutNodes: SceneNode[] = [];
    const cutoutStrokeW = Math.max(1.75, Number((strokeWidth + 0.25).toFixed(2)));

    if (fm.cutoutStrokes && fm.cutoutStrokes.length > 0) {
      const cutStrokeSvg = wrapSvg(
        fm.cutoutStrokes.join(' '),
        `fill="none" stroke="#000000" stroke-width="${cutoutStrokeW}" stroke-linecap="round" stroke-linejoin="round"`
      );
      const cutTemp = figma.createNodeFromSvg(cutStrokeSvg);
      for (const child of [...cutTemp.children]) {
        container.appendChild(child);
        if (child.type === 'VECTOR') {
          child.strokeCap = 'ROUND';
          child.strokeJoin = 'ROUND';
          child.strokeWeight = cutoutStrokeW;
          const outlined = child.outlineStroke();
          if (outlined) {
            container.appendChild(outlined);
            cutoutNodes.push(outlined);
            child.remove();
          } else {
            cutoutNodes.push(child);
          }
        } else {
          cutoutNodes.push(child);
        }
      }
      cutTemp.remove();
    }

    if (fm.cutoutFills && fm.cutoutFills.length > 0) {
      const cutFillSvg = wrapSvg(fm.cutoutFills.join(' '), `fill="#000000" stroke="none"`);
      const cutFillTemp = figma.createNodeFromSvg(cutFillSvg);
      for (const child of [...cutFillTemp.children]) {
        container.appendChild(child);
        cutoutNodes.push(child);
      }
      cutFillTemp.remove();
    }

    if (baseNodes.length > 0 && cutoutNodes.length > 0) {
      let baseTarget: SceneNode = baseNodes[0];
      if (baseNodes.length > 1) {
        baseTarget = figma.union(baseNodes, container);
        baseTarget.name = 'silhouette';
      }
      const subtracted = figma.subtract([baseTarget, ...cutoutNodes], container);
      subtracted.name = 'vector';
      applyFillStyle(subtracted, paint);
    } else if (baseNodes.length > 1) {
      const united = figma.union(baseNodes, container);
      united.name = 'vector';
      applyFillStyle(united, paint);
    }

    if (fm.externalStrokes && fm.externalStrokes.length > 0) {
      const extSvg = wrapSvg(
        fm.externalStrokes.join(' '),
        `fill="none" stroke="#0A0A0A" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"`
      );
      const extTemp = figma.createNodeFromSvg(extSvg);
      for (const child of [...extTemp.children]) {
        container.appendChild(child);
        applyStrokeStyle(child, paint, strokeWidth);
      }
      extTemp.remove();
    }
  }

  for (const child of container.children) {
    if ('constraints' in child) {
      child.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
    }
  }

  if (scaleToSize && scaleToSize !== 24) {
    container.resize(scaleToSize, scaleToSize);
  }
}

function ensureBuildContainer(
  page: PageNode,
  variant: 'stroke' | 'fill',
  tokens: DesignTokens,
  bindTokens: boolean
): FrameNode {
  const title =
    variant === 'stroke'
      ? 'Vi Icons — Outline'
      : 'Vi Icons — Filled';
  const existing = page.children.find(
    (n) => n.type === 'FRAME' && n.name === title
  ) as FrameNode | undefined;
  if (existing) return existing;

  const wrapper = figma.createFrame();
  wrapper.name = title;
  wrapper.layoutMode = 'VERTICAL';
  wrapper.primaryAxisSizingMode = 'AUTO';
  wrapper.counterAxisSizingMode = 'AUTO';
  wrapper.itemSpacing = 28;
  wrapper.paddingTop = OUTER_PADDING;
  wrapper.paddingBottom = OUTER_PADDING;
  wrapper.paddingLeft = OUTER_PADDING;
  wrapper.paddingRight = OUTER_PADDING;
  wrapper.cornerRadius = Math.min(48, OUTER_RADIUS);
  wrapper.fills = [makePaint(tokens.bgPrimary, FALLBACK_BG_PAGE, bindTokens)];
  wrapper.strokes = [makePaint(tokens.borderSecondary, FALLBACK_BORDER, bindTokens)];
  wrapper.strokeWeight = 1;
  wrapper.strokeAlign = 'INSIDE';

  let maxX = 0;
  let minY = 0;
  for (const child of page.children) {
    if (child.id === wrapper.id) continue;
    const right = child.x + child.width;
    if (right > maxX) maxX = right;
    if (child.y < minY) minY = child.y;
  }
  wrapper.x = maxX > 0 ? maxX + 160 : 0;
  wrapper.y = minY;

  page.appendChild(wrapper);
  return wrapper;
}

function updateSectionCount(section: FrameNode, count: number): void {
  const badgeText = section.findOne(
    (n) => n.type === 'TEXT' && n.name === 'Count'
  ) as TextNode | null;
  if (badgeText) {
    badgeText.characters = String(count);
  }
}

function ensureCategorySection(
  parent: FrameNode,
  categoryTitle: string,
  tokens: DesignTokens,
  fonts: LoadedFonts,
  textStyles: DesignTextStyles,
  bindTokens: boolean
): { section: FrameNode; grid: FrameNode } {
  const name = categoryTitle || 'General';
  const existing = parent.children.find(
    (n) => n.type === 'FRAME' && n.name === name
  ) as FrameNode | undefined;
  if (existing) {
    const grid = existing.children.find(
      (c) => c.type === 'FRAME' && c.name === 'Icon Grid'
    ) as FrameNode | undefined;
    if (grid) return { section: existing, grid };
  }

  // Category Container matching main file (Auto Layout + Radius Rule: Inner 16 + Pad 24 = 40)
  const section = figma.createFrame();
  section.name = name;
  section.layoutMode = 'VERTICAL';
  section.primaryAxisSizingMode = 'AUTO';
  section.counterAxisSizingMode = 'AUTO';
  section.itemSpacing = 20;
  section.paddingTop = SECTION_PADDING;
  section.paddingBottom = SECTION_PADDING;
  section.paddingLeft = SECTION_PADDING;
  section.paddingRight = SECTION_PADDING;
  section.cornerRadius = SECTION_RADIUS;
  section.fills = [makePaint(tokens.bgPrimary, FALLBACK_BG_PAGE, bindTokens)];
  section.strokes = [makePaint(tokens.borderSecondary, FALLBACK_BORDER, bindTokens)];
  section.strokeWeight = 1;
  section.strokeAlign = 'INSIDE';

  // Header Row: Category Title + Pill Count Badge
  const header = figma.createFrame();
  header.name = 'Header';
  header.layoutMode = 'HORIZONTAL';
  header.primaryAxisSizingMode = 'AUTO';
  header.counterAxisSizingMode = 'AUTO';
  header.counterAxisAlignItems = 'CENTER';
  header.itemSpacing = 10;
  header.fills = [];

  const titleNode = figma.createText();
  titleNode.name = 'Title';
  titleNode.fontName = fonts.title;
  titleNode.fontSize = 22;
  titleNode.lineHeight = { value: 28, unit: 'PIXELS' };
  titleNode.letterSpacing = { value: -0.02, unit: 'PERCENT' };
  titleNode.characters = name;
  titleNode.fills = [makePaint(tokens.textPrimary, FALLBACK_TEXT_PRIMARY, bindTokens)];
  if (textStyles.sectionTitle) {
    try {
      titleNode.setTextStyleIdAsync(textStyles.sectionTitle.id);
    } catch {
      // keep Satoshi direct style
    }
  }
  header.appendChild(titleNode);

  // Pill Count Badge
  const badge = figma.createFrame();
  badge.name = 'Count Badge';
  badge.layoutMode = 'HORIZONTAL';
  badge.primaryAxisSizingMode = 'AUTO';
  badge.counterAxisSizingMode = 'AUTO';
  badge.primaryAxisAlignItems = 'CENTER';
  badge.counterAxisAlignItems = 'CENTER';
  badge.paddingTop = 3;
  badge.paddingBottom = 3;
  badge.paddingLeft = 10;
  badge.paddingRight = 10;
  badge.cornerRadius = 9999;
  badge.fills = [makePaint(tokens.bgSecondary, FALLBACK_BG_CARD, bindTokens)];
  badge.strokes = [makePaint(tokens.borderSecondary, FALLBACK_BORDER, bindTokens)];
  badge.strokeWeight = 1;
  badge.strokeAlign = 'INSIDE';

  const countText = figma.createText();
  countText.name = 'Count';
  countText.fontName = fonts.medium;
  countText.fontSize = 12;
  countText.lineHeight = { value: 16, unit: 'PIXELS' };
  countText.characters = '0';
  countText.fills = [makePaint(tokens.textTertiary, FALLBACK_TEXT_TERTIARY, bindTokens)];
  badge.appendChild(countText);
  header.appendChild(badge);
  section.appendChild(header);

  // Auto-Layout Wrap Grid (5 columns of 148px cards + 14px gap = 796px wide)
  const grid = figma.createFrame();
  grid.name = 'Icon Grid';
  grid.layoutMode = 'HORIZONTAL';
  grid.layoutWrap = 'WRAP';
  grid.resize(796, 100);
  grid.primaryAxisSizingMode = 'FIXED';
  grid.counterAxisSizingMode = 'AUTO';
  grid.itemSpacing = 14;
  grid.counterAxisSpacing = 14;
  grid.fills = [];

  section.appendChild(grid);
  parent.appendChild(section);
  return { section, grid };
}

function createShowcaseCard(
  comp: ComponentNode,
  label: string,
  tokens: DesignTokens,
  fonts: LoadedFonts,
  bindTokens: boolean
): FrameNode {
  const card = figma.createFrame();
  card.name = `Card / ${label}`;
  card.layoutMode = 'VERTICAL';
  card.resize(148, 96);
  card.primaryAxisSizingMode = 'AUTO';
  card.counterAxisSizingMode = 'FIXED';
  card.primaryAxisAlignItems = 'CENTER';
  card.counterAxisAlignItems = 'CENTER';
  card.paddingTop = CARD_PADDING_V;
  card.paddingBottom = CARD_PADDING_V;
  card.paddingLeft = CARD_PADDING_H;
  card.paddingRight = CARD_PADDING_H;
  card.itemSpacing = CARD_GAP;
  card.cornerRadius = CARD_RADIUS;
  card.fills = [makePaint(tokens.bgSecondary, FALLBACK_BG_CARD, bindTokens)];
  card.strokes = [makePaint(tokens.borderSecondary, FALLBACK_BORDER, bindTokens)];
  card.strokeWeight = 1;
  card.strokeAlign = 'INSIDE';

  bindNumberField(card, 'topLeftRadius', tokens.radiusXl, bindTokens);
  bindNumberField(card, 'topRightRadius', tokens.radiusXl, bindTokens);
  bindNumberField(card, 'bottomLeftRadius', tokens.radiusXl, bindTokens);
  bindNumberField(card, 'bottomRightRadius', tokens.radiusXl, bindTokens);
  bindNumberField(card, 'paddingTop', tokens.spacing2xl, bindTokens);
  bindNumberField(card, 'paddingBottom', tokens.spacing2xl, bindTokens);
  bindNumberField(card, 'paddingLeft', tokens.spacingXl, bindTokens);
  bindNumberField(card, 'paddingRight', tokens.spacingXl, bindTokens);
  bindNumberField(card, 'itemSpacing', tokens.spacingLg, bindTokens);

  card.appendChild(comp);

  const labelNode = figma.createText();
  labelNode.name = 'Label';
  labelNode.fontName = fonts.medium;
  labelNode.fontSize = 12;
  labelNode.lineHeight = { value: 16, unit: 'PIXELS' };
  labelNode.textAlignHorizontal = 'CENTER';
  labelNode.characters = label;
  labelNode.fills = [makePaint(tokens.textSecondary, FALLBACK_TEXT_SECONDARY, bindTokens)];
  labelNode.layoutAlign = 'STRETCH';
  card.appendChild(labelNode);

  return card;
}

async function handleScan(msg: ScanRequest): Promise<void> {
  const page = getTargetPage(msg.targetScope);
  await page.loadAsync();
  const index = indexExistingComponents(page);
  const tokens = await discoverDesignTokens();

  let outlineCount = 0;
  let filledCount = 0;
  for (const key of index.keys()) {
    if (key.startsWith('icon/outline/')) outlineCount++;
    else if (key.startsWith('icon/filled/')) filledCount++;
  }

  figma.ui.postMessage({
    type: 'SCAN_RESULT',
    pageName: page.name,
    outlineCount,
    filledCount,
    hasToken: Boolean(tokens.fgPrimary),
    tokenName: tokens.fgPrimary ? tokens.fgPrimary.name : null
  });
}

async function handleSyncOrBuild(msg: SyncRequest): Promise<void> {
  const page = getTargetPage(msg.targetScope);
  await page.loadAsync();
  const index = indexExistingComponents(page);
  const tokens = await discoverDesignTokens();
  const fonts = await loadSystemFonts();
  const textStyles = await discoverTextStyles();
  const fgPaint = makePaint(tokens.fgPrimary, DEFAULT_FG, msg.bindTokens);

  const variants: ('stroke' | 'fill')[] =
    msg.variant === 'both' ? ['stroke', 'fill'] : [msg.variant];

  const totalSteps = msg.icons.length * variants.length;
  let processed = 0;
  let updatedCount = 0;
  let createdCount = 0;
  let skippedCount = 0;

  for (const variant of variants) {
    const prefix = variant === 'stroke' ? 'outline' : 'filled';
    let buildWrapper: FrameNode | null = null;
    const touchedSections = new Map<string, { section: FrameNode; grid: FrameNode }>();

    for (const icon of msg.icons) {
      const catTitle = getCategoryTitle(icon);
      const label = icon.label || icon.name;
      const existing = findMatchingComponent(index, icon, variant);
      const description =
        icon.tags && icon.tags.length > 0
          ? `${label} (${catTitle}) — Tags: ${icon.tags.join(', ')}`
          : `${label} (${catTitle})`;

      if (existing) {
        if (msg.type === 'SYNC_EXISTING' || msg.type === 'SYNC_AND_BUILD') {
          populateIconContainer(existing, icon, variant, msg.strokeWidth, fgPaint);
          if (msg.updateDescriptions) {
            existing.description = description;
          }
          updatedCount++;
        } else {
          skippedCount++;
        }
      } else if (msg.type === 'BUILD_MISSING' || msg.type === 'SYNC_AND_BUILD') {
        if (!buildWrapper) {
          buildWrapper = ensureBuildContainer(page, variant, tokens, msg.bindTokens);
        }
        let bucket = touchedSections.get(catTitle);
        if (!bucket) {
          bucket = ensureCategorySection(
            buildWrapper,
            catTitle,
            tokens,
            fonts,
            textStyles,
            msg.bindTokens
          );
          touchedSections.set(catTitle, bucket);
        }

        const comp = figma.createComponent();
        comp.name = `icon/${prefix}/${icon.category || 'general'}/${icon.name}`;
        comp.resizeWithoutConstraints(24, 24);
        if (msg.updateDescriptions) {
          comp.description = description;
        }
        populateIconContainer(comp, icon, variant, msg.strokeWidth, fgPaint);

        const card = createShowcaseCard(comp, label, tokens, fonts, msg.bindTokens);
        bucket.grid.appendChild(card);
        index.set(normalizeKey(comp.name), comp);
        createdCount++;
      } else {
        skippedCount++;
      }

      processed++;
      if (processed % 15 === 0 || processed === totalSteps) {
        figma.ui.postMessage({
          type: 'SYNC_PROGRESS',
          processed,
          total: totalSteps,
          updatedCount,
          createdCount,
          skippedCount
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    // Update every category section's pill count badge accurately
    for (const { section, grid } of touchedSections.values()) {
      updateSectionCount(section, grid.children.length);
    }
  }

  figma.ui.postMessage({
    type: 'SYNC_DONE',
    updatedCount,
    createdCount,
    skippedCount,
    pageName: page.name
  });

  figma.notify(
    `Vi Icons: ${updatedCount} updated, ${createdCount} created on "${page.name}"`
  );
}

async function handleInsert(msg: InsertRequest): Promise<void> {
  const tokens = await discoverDesignTokens();
  const fgPaint = makePaint(tokens.fgPrimary, DEFAULT_FG, msg.bindTokens);
  const prefix = msg.variant === 'stroke' ? 'outline' : 'filled';

  const node = msg.asComponent ? figma.createComponent() : figma.createFrame();
  node.name = `icon/${prefix}/${msg.icon.category || 'general'}/${msg.icon.name}`;
  node.fills = [];
  if (node.type === 'COMPONENT' && msg.icon.tags?.length) {
    node.description = `${msg.icon.label || msg.icon.name} (${getCategoryTitle(msg.icon)}) — Tags: ${msg.icon.tags.join(', ')}`;
  }

  populateIconContainer(node, msg.icon, msg.variant, msg.strokeWidth, fgPaint, msg.size);

  const center = figma.viewport.center;
  node.x = Math.round(center.x - msg.size / 2);
  node.y = Math.round(center.y - msg.size / 2);
  figma.currentPage.appendChild(node);
  figma.currentPage.selection = [node];
  figma.notify(`Inserted ${msg.icon.label || msg.icon.name} (${msg.variant}, ${msg.size}px)`);
}

function isMonoInk(c: RGB): boolean {
  return (
    Math.abs(c.r - 0x18 / 255) < 0.05 &&
    Math.abs(c.g - 0x18 / 255) < 0.05 &&
    Math.abs(c.b - 0x1b / 255) < 0.05
  );
}

function bindMonoPaints(root: SceneNode, fgVar: Variable): void {
  if (!('findAllWithCriteria' in root)) return;
  const targets = root.findAllWithCriteria({
    types: ['VECTOR', 'ELLIPSE', 'RECTANGLE', 'POLYGON', 'BOOLEAN_OPERATION', 'STAR', 'LINE']
  });
  for (const n of targets) {
    if ('fills' in n && Array.isArray(n.fills)) {
      let changed = false;
      const nextFills = n.fills.map((p) => {
        if (p.type === 'SOLID' && isMonoInk(p.color)) {
          changed = true;
          return figma.variables.setBoundVariableForPaint(p, 'color', fgVar);
        }
        return p;
      });
      if (changed) n.fills = nextFills;
    }
    if ('strokes' in n && Array.isArray(n.strokes)) {
      let changed = false;
      const nextStrokes = n.strokes.map((p) => {
        if (p.type === 'SOLID' && isMonoInk(p.color)) {
          changed = true;
          return figma.variables.setBoundVariableForPaint(p, 'color', fgVar);
        }
        return p;
      });
      if (changed) n.strokes = nextStrokes;
    }
  }
}

async function handleInsertOtherAsset(msg: InsertOtherAssetRequest): Promise<void> {
  const tokens = await discoverDesignTokens();
  const baseW = msg.width || 32;
  const baseH = msg.height || 32;
  const scale = msg.targetSize / Math.max(baseW, baseH);
  const outW = Math.max(12, Math.round(baseW * scale));
  const outH = Math.max(12, Math.round(baseH * scale));

  const container = msg.asComponent ? figma.createComponent() : figma.createFrame();
  container.name = `${msg.tokenPrefix}/${msg.slug}/${msg.variant.toLowerCase()}`;
  container.fills = [];
  container.clipsContent = false;
  container.resizeWithoutConstraints(outW, outH);

  const svgFrame = figma.createNodeFromSvg(msg.svg);
  svgFrame.name = 'Vector';
  svgFrame.fills = [];
  svgFrame.clipsContent = false;
  const fitScale = Math.min(outW / (svgFrame.width || baseW), outH / (svgFrame.height || baseH));
  svgFrame.rescale(fitScale);
  svgFrame.x = (outW - svgFrame.width) / 2;
  svgFrame.y = (outH - svgFrame.height) / 2;
  container.appendChild(svgFrame);

  if (msg.isMono && msg.bindTokens && tokens.fgPrimary) {
    bindMonoPaints(svgFrame, tokens.fgPrimary);
  }

  if (container.type === 'COMPONENT') {
    container.description = `${msg.label} (${msg.collectionId} · ${msg.variant})`;
  }

  const center = figma.viewport.center;
  container.x = Math.round(center.x - outW / 2);
  container.y = Math.round(center.y - outH / 2);
  figma.currentPage.appendChild(container);
  figma.currentPage.selection = [container];
  figma.notify(`Inserted ${msg.label} (${msg.variant}, ${outW}×${outH}px)`);
}

figma.ui.onmessage = async (msg: PluginMessage) => {
  try {
    if (msg.type === 'SCAN_DOCUMENT') {
      await handleScan(msg);
    } else if (
      msg.type === 'SYNC_EXISTING' ||
      msg.type === 'BUILD_MISSING' ||
      msg.type === 'SYNC_AND_BUILD'
    ) {
      await handleSyncOrBuild(msg);
    } else if (msg.type === 'INSERT_ICON') {
      await handleInsert(msg);
    } else if (msg.type === 'INSERT_OTHER_ASSET') {
      await handleInsertOtherAsset(msg);
    } else if (msg.type === 'RESIZE') {
      const w = Math.max(340, Math.min(960, Math.round(msg.width)));
      const h = Math.max(460, Math.min(920, Math.round(msg.height)));
      figma.ui.resize(w, h);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    figma.ui.postMessage({ type: 'ERROR', message });
    figma.notify(`Vi Icons Error: ${message}`, { error: true });
  }
};
