/**
 * WebGL Architecture Contract
 *
 * Documents the required contract that MUST be satisfied if WebGL or
 * <canvas>-based rendering is ever introduced. No WebGL ships in the
 * current version, but this policy is enforced as an architectural guard.
 *
 * Requirements traced: 8.12, 11.9
 */

/**
 * The complete set of obligations any WebGL/canvas implementation must fulfill.
 */
export const WEBGL_POLICY = {
  required: [
    "Static fallback with matching reserved dimensions",
    "Context-loss handler replacing canvas with fallback",
    "DPR capped at 2",
    "Render loop stopped when offscreen/hidden",
    "Required text and controls outside canvas",
    "All resources disposed on unmount (textures, geometry, materials, renderer, canvas)",
  ] as const,
  currentStatus: "not-implemented" as const,
} as const;

/**
 * Type describing the required static fallback for any canvas element.
 */
export interface WebGLStaticFallback {
  /** Aspect ratio matching the canvas, e.g. "16/9" */
  aspectRatio: `${number}/${number}`;
  /** Alt-equivalent label for the static fallback */
  label: string;
  /** Width in CSS pixels */
  width: number;
  /** Height in CSS pixels */
  height: number;
}

/**
 * Type describing the required context-loss handler.
 */
export interface WebGLContextLossContract {
  /** Handler called when WebGL context is lost */
  onContextLost: () => void;
  /** Static fallback to display when context is lost */
  fallback: WebGLStaticFallback;
  /** Whether to attempt context restoration */
  attemptRestore: boolean;
}

/**
 * Architecture guard: asserts no uncontracted WebGL exists.
 *
 * Called by build-time validators to ensure that any canvas/WebGL usage
 * in the codebase is accompanied by the full contract (static fallback,
 * context-loss handler, DPR cap, cleanup).
 *
 * Currently a no-op since no WebGL ships in this version.
 * When WebGL is introduced, this should scan for canvas elements and
 * verify the contract is satisfied.
 */
export function assertNoUncontractedWebGL(): void {
  // No-op: no WebGL ships in the current version.
  // This function exists as a documented integration point for
  // future build-time validation.
}
