type Point = [number, number, number];
export type ModelView = { position: Point; target: Point };

// A run of unit selections has one return point: the view before the first unit.
export function createSelectionReturn() {
  let saved: ModelView | null = null;
  return {
    remember(view: ModelView) {
      saved ??= { position: [...view.position], target: [...view.target] };
    },
    clear(restore = false): ModelView | null {
      const view = restore ? saved : null;
      saved = null;
      return view;
    },
  };
}
