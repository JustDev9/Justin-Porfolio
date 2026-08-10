export { createResourceRegistry } from "./resource-registry";
export type {
  ResourceRegistry,
  DisposableResource,
  ResourceSnapshot,
  ResourceKind,
} from "./resource-registry";
export { useResourceRegistry } from "./useResourceRegistry";

export {
  ROUTE_ENTER_DURATION,
  ROUTE_EXIT_DURATION,
  ROUTE_REDUCED_MOTION_DURATION,
  CHAPTER_REVEAL_DURATION,
  CHAPTER_REVEAL_STAGGER,
  CHAPTER_MEDIA_SCALE,
  CHAPTER_PARALLAX_PERCENT,
} from "./timing";

export { ANIMATION_OWNERSHIP, validateOwnership } from "./registry";
export type { AnimationSystem, AnimationPhase, PropertyOwnership } from "./registry";
