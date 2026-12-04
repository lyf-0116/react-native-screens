package com.swmansion.rnscreens.core.containers.stack.animation.engine.binding

/**
 * A track bound to one view's pixel space, evaluated per frame as a function of the screen
 * timeline's time. Endpoints and the interpolator are resolved once per animator.
 */
internal interface TrackBinding {
    /**
     * [eased] is false while a seek controller drives the timeline, see `createTimelineAnimator`.
     */
    fun apply(
        timeMs: Float,
        eased: Boolean,
    )

    /**
     * Puts the binding's own target back to its rest value. Idempotent, and mandatory: fragment
     * views are retained across detach, so a canceled or reversed transition must not leave
     * them displaced.
     */
    fun restore()

    /**
     * Sets the binding up for a forward play only. A reversed start (a canceled gesture's spring)
     * and a resume never call this: the target keeps its current progress instead of replaying
     * the entry values.
     */
    fun onStart() = Unit

    /**
     * Freezes the binding at the paused progress. Nothing is detached or reset here, so a resume
     * or a reversed spring continues exactly where the pause happened; [restore] is reserved for
     * the finished and canceled paths.
     */
    fun onPause() = Unit
}
