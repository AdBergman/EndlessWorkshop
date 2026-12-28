export type PixelTooltipPlacement = "right" | "left";
export type PixelTooltipCoords = { x: number; y: number; mode: "pixel"; placement?: PixelTooltipPlacement };

const TOOLTIP_GAP_PX = 10;
const TOOLTIP_MAX_WIDTH_PX = 320;

/**
 * Calculates the absolute pixel coordinates for a tooltip.
 */
export const getHoverCoordsForElement = (element: HTMLElement): PixelTooltipCoords => {
    const rect = element.getBoundingClientRect();
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const availableRight = viewportWidth - rect.right;
    const availableLeft = rect.left;
    const placement: PixelTooltipPlacement = availableRight < TOOLTIP_MAX_WIDTH_PX + TOOLTIP_GAP_PX
        && availableLeft >= TOOLTIP_MAX_WIDTH_PX + TOOLTIP_GAP_PX
        ? "left"
        : "right";

    return {
        x: (placement === "left" ? rect.left : rect.right) + window.scrollX
            + (placement === "left" ? -TOOLTIP_GAP_PX : TOOLTIP_GAP_PX),
        y: rect.top + window.scrollY,
        mode: "pixel",
        placement,
    };
};
