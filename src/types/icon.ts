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
