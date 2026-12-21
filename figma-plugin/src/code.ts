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

function getCategoryTitle(icon: CatalogIcon): string {
  const raw = icon.categoryTitle || icon.categoryLabel || icon.category || 'General';
  return raw.charAt(0).toUpperCase() + raw.slice(1);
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

interface ScanRequest {
  type: 'SCAN_DOCUMENT';
  catalogNames: string[];
  targetScope: 'icons-page' | 'current-page';
}

type PluginMessage = SyncRequest | InsertRequest | ScanRequest | { type: 'RESIZE'; width: number; height: number };

const DEFAULT_COLOR: RGB = { r: 0.04, g: 0.04, b: 0.04 };

figma.showUI(__html__, { width: 420, height: 640, themeColors: false });

async function findForegroundVariable(): Promise<Variable | null> {
  try {
    const vars = await figma.variables.getLocalVariablesAsync('COLOR');
    const priorityNames = [
      'colors/foreground/primary',
      'icon/primary',
      'colors/icon/primary',
      'foreground/primary',
      'colors/text/primary'
    ];
    for (const target of priorityNames) {
      const found = vars.find((v) => v.name.toLowerCase() === target);
      if (found) return found;
    }
    return null;
  } catch {
    return null;
  }
}

function makePaint(fgVar: Variable | null, bindTokens: boolean): SolidPaint {
  const base: SolidPaint = { type: 'SOLID', color: DEFAULT_COLOR };
  if (bindTokens && fgVar) {
    return figma.variables.setBoundVariableForPaint(base, 'color', fgVar);
  }
  return base;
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
    const lower = normalizeKey(comp.name);
    map.set(lower, comp);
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

  // Fallback match by suffix `/[name]` within same prefix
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
  if ('fills' in node) {
    node.fills = [];
  }
  if ('strokes' in node) {
    node.strokes = [paint];
  }
  if ('strokeWeight' in node) {
    node.strokeWeight = strokeWidth;
  }
  if ('strokeCap' in node && node.strokeCap !== figma.mixed) {
    node.strokeCap = 'ROUND';
  }
  if ('strokeJoin' in node && node.strokeJoin !== figma.mixed) {
    node.strokeJoin = 'ROUND';
  }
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
  if ('fills' in node) {
    node.fills = [paint];
  }
  if ('strokes' in node) {
    node.strokes = [];
  }
  if ('constraints' in node) {
    node.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
  }
  if ('children' in node) {
    for (const child of node.children) {
      applyFillStyle(child, paint);
    }
  }
}

function extractVectorsFromSvg(svg: string): SceneNode[] {
  const frame = figma.createNodeFromSvg(svg);
  const children = [...frame.children];
  // Reparent later; keep frame alive until extracted
  return children.map((c) => {
    c.x = c.x;
    c.y = c.y;
    return c;
  });
}

function populateIconContainer(
  container: ComponentNode | FrameNode,
  icon: CatalogIcon,
  variant: 'stroke' | 'fill',
  strokeWidth: number,
  paint: SolidPaint,
  scaleToSize?: number
): void {
  // Remove existing artwork children
  for (const child of [...container.children]) {
    child.remove();
  }

  container.resizeWithoutConstraints(24, 24);
  container.clipsContent = false;

  const fm = icon.fillModel;
  const useFillMode = variant === 'fill' && fm && fm.hasContainer && fm.fillShapes.length > 0;

  if (!useFillMode) {
    // Live stroke-only vector paths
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
    // True vector Fill mode with boolean cutouts (works on any Light/Dark background!)
    const fillSvg = wrapSvg(
      fm.fillShapes.join(' '),
      `fill="#0A0A0A" stroke="#0A0A0A" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round"`
    );
    const fillTemp = figma.createNodeFromSvg(fillSvg);
    const baseNodes: SceneNode[] = [];
    for (const child of [...fillTemp.children]) {
      // Outline the subtle 0.75px rounding stroke if needed, or keep clean filled vector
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

    // External strokes (e.g., eraser baseline, router signal waves)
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

  // Ensure every direct child scales cleanly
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
  variant: 'stroke' | 'fill'
): FrameNode {
  const title = variant === 'stroke' ? 'Clear Icons — Outline (Synced)' : 'Clear Icons — Filled (Synced)';
  const existing = page.children.find(
    (n) => n.type === 'FRAME' && n.name === title
  ) as FrameNode | undefined;
  if (existing) return existing;

  const wrapper = figma.createFrame();
  wrapper.name = title;
  wrapper.layoutMode = 'VERTICAL';
  wrapper.primaryAxisSizingMode = 'AUTO';
  wrapper.counterAxisSizingMode = 'AUTO';
  wrapper.itemSpacing = 32;
  wrapper.paddingTop = 32;
  wrapper.paddingBottom = 32;
  wrapper.paddingLeft = 32;
  wrapper.paddingRight = 32;
  wrapper.cornerRadius = 16;
  wrapper.fills = [{ type: 'SOLID', color: { r: 0.98, g: 0.98, b: 0.98 } }];
  wrapper.strokes = [{ type: 'SOLID', color: { r: 0.9, g: 0.9, b: 0.9 } }];
  wrapper.strokeWeight = 1;

  // Position neatly to the right of existing content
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

function ensureCategoryGrid(
  parent: FrameNode,
  categoryTitle: string
): FrameNode {
  const name = categoryTitle || 'General';
  const existing = parent.children.find(
    (n) => n.type === 'FRAME' && n.name === name
  ) as FrameNode | undefined;
  if (existing) {
    const grid = existing.children.find(
      (c) => c.type === 'FRAME' && c.name === 'Grid'
    ) as FrameNode | undefined;
    if (grid) return grid;
  }

  const section = figma.createFrame();
  section.name = name;
  section.layoutMode = 'VERTICAL';
  section.primaryAxisSizingMode = 'AUTO';
  section.counterAxisSizingMode = 'AUTO';
  section.itemSpacing = 12;
  section.fills = [];

  const grid = figma.createFrame();
  grid.name = 'Grid';
  grid.layoutMode = 'HORIZONTAL';
  grid.layoutWrap = 'WRAP';
  grid.resize(840, 40);
  grid.primaryAxisSizingMode = 'FIXED';
  grid.counterAxisSizingMode = 'AUTO';
  grid.itemSpacing = 16;
  grid.counterAxisSpacing = 16;
  grid.fills = [];

  section.appendChild(grid);
  parent.appendChild(section);
  return grid;
}

async function handleScan(msg: ScanRequest): Promise<void> {
  const page = getTargetPage(msg.targetScope);
  await page.loadAsync();
  const index = indexExistingComponents(page);
  const fgVar = await findForegroundVariable();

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
    hasToken: Boolean(fgVar),
    tokenName: fgVar ? fgVar.name : null
  });
}

async function handleSyncOrBuild(msg: SyncRequest): Promise<void> {
  const page = getTargetPage(msg.targetScope);
  await page.loadAsync();
  const index = indexExistingComponents(page);
  const fgVar = await findForegroundVariable();
  const paint = makePaint(fgVar, msg.bindTokens);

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

    for (const icon of msg.icons) {
      const catTitle = getCategoryTitle(icon);
      const existing = findMatchingComponent(index, icon, variant);
      const description =
        icon.tags && icon.tags.length > 0
          ? `${icon.label || icon.name} (${catTitle}) — Tags: ${icon.tags.join(', ')}`
          : `${icon.label || icon.name} (${catTitle})`;

      if (existing) {
        if (msg.type === 'SYNC_EXISTING' || msg.type === 'SYNC_AND_BUILD') {
          populateIconContainer(existing, icon, variant, msg.strokeWidth, paint);
          if (msg.updateDescriptions) {
            existing.description = description;
          }
          updatedCount++;
        } else {
          skippedCount++;
        }
      } else if (msg.type === 'BUILD_MISSING' || msg.type === 'SYNC_AND_BUILD') {
        if (!buildWrapper) {
          buildWrapper = ensureBuildContainer(page, variant);
        }
        const grid = ensureCategoryGrid(buildWrapper, catTitle);
        const comp = figma.createComponent();
        comp.name = `icon/${prefix}/${icon.category || 'general'}/${icon.name}`;
        comp.resizeWithoutConstraints(24, 24);
        if (msg.updateDescriptions) {
          comp.description = description;
        }
        populateIconContainer(comp, icon, variant, msg.strokeWidth, paint);
        grid.appendChild(comp);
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
        // Yield briefly to keep Figma UI responsive
        await new Promise((r) => setTimeout(r, 0));
      }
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
    `Clear Icons: ${updatedCount} updated, ${createdCount} created on "${page.name}"`
  );
}

async function handleInsert(msg: InsertRequest): Promise<void> {
  const fgVar = await findForegroundVariable();
  const paint = makePaint(fgVar, msg.bindTokens);
  const prefix = msg.variant === 'stroke' ? 'outline' : 'filled';

  const node = msg.asComponent ? figma.createComponent() : figma.createFrame();
  node.name = `icon/${prefix}/${msg.icon.category}/${msg.icon.name}`;
  node.fills = [];
  if (node.type === 'COMPONENT' && msg.icon.tags?.length) {
    node.description = `${msg.icon.label || msg.icon.name} (${getCategoryTitle(msg.icon)}) — Tags: ${msg.icon.tags.join(', ')}`;
  }

  populateIconContainer(node, msg.icon, msg.variant, msg.strokeWidth, paint, msg.size);

  const center = figma.viewport.center;
  node.x = Math.round(center.x - msg.size / 2);
  node.y = Math.round(center.y - msg.size / 2);
  figma.currentPage.appendChild(node);
  figma.currentPage.selection = [node];
  figma.notify(`Inserted ${msg.icon.label} (${msg.variant}, ${msg.size}px)`);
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
    } else if (msg.type === 'RESIZE') {
      figma.ui.resize(msg.width, msg.height);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    figma.ui.postMessage({ type: 'ERROR', message });
    figma.notify(`Clear Icons Error: ${message}`, { error: true });
  }
};
