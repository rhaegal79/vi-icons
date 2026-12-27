export interface IconFillModel {
  hasContainer: boolean;
  fillShapes: string[];
  cutoutStrokes: string[];
  cutoutFills: string[];
  externalStrokes: string[];
}

export interface IconItem {
  id: string;
  name: string;
  label: string;
  category: string;
  categoryTitle: string;
  usage: string;
  tags: string[];
  svgInner: string;
  fillModel: IconFillModel;
}

export type IconStyleMode = 'stroke' | 'fill';
export type StrokeWidthOption = 1 | 1.5 | 2;
export type IconSizeOption = 16 | 20 | 24 | 32;

export interface IconControlsState {
  styleMode: IconStyleMode;
  strokeWidth: StrokeWidthOption;
  size: IconSizeOption;
}

export interface CategoryInfo {
  slug: string;
  title: string;
  count: number;
}

export type IconTabId =
  | 'ui'
  | 'file-types'
  | 'social-ai'
  | 'app-icons'
  | 'payments'
  | 'flags'
  | 'cursors';

export type OtherIconTabId = Exclude<IconTabId, 'ui'>;

export interface OtherIconAsset {
  id: string;
  slug: string;
  label: string;
  tags: string[];
  width: number;
  height: number;
  variants: Record<string, string>;
}

export interface OtherIconTabConfig {
  id: OtherIconTabId;
  label: string;
  shortLabel: string;
  description: string;
  tokenPrefix: string;
  variantLabel: string;
  variants: string[];
  defaultVariant: string;
  count: number;
  rawCount: number;
  aspectRatio: 'square' | 'wide';
  monoVariants?: string[];
  lightTileOnDarkVariants?: string[];
  load: () => Promise<OtherIconAsset[]>;
}

export interface LibraryTabMeta {
  id: IconTabId;
  label: string;
  count: number;
}
