package com.swmansion.rnscreens.core.containers.stack.animation.engine.binding

import android.view.View
import android.view.ViewGroup
import android.view.animation.Interpolator
import com.swmansion.rnscreens.core.containers.stack.animation.timeline.Timing

/**
 * A scrim over one screen, hosted in that screen's own overlay so it draws above the screen's
 * content and below its siblings. It is attached lazily on the first frame that draws it (which
 * is also the first seek frame of a predictive-back gesture) and removed once by [restore].
 * A pause keeps it in place at the frozen alpha so a resume or a reversed spring continues from
 * that progress instead of replaying the entry value.
 */
internal class ScrimBinding(
    private val host: ViewGroup,
    color: Int,
    private val from: Float,
    private val to: Float,
    private val timing: Timing,
    private val interpolator: Interpolator,
) : TrackBinding {
    private val scrim =
        View(host.context).apply {
            setBackgroundColor(color)
            alpha = from
        }

    private var attached = false
    private var laidOutWidth = 0
    private var laidOutHeight = 0

    override fun apply(
        timeMs: Float,
        eased: Boolean,
    ) {
        ensureShown()
        val progress = timing.progressAt(timeMs)
        scrim.alpha = from + (to - from) * if (eased) interpolator.getInterpolation(progress) else progress
    }

    override fun onStart() = ensureShown()

    /**
     * Unconditional and idempotent: the same call backs both the finished and the canceled paths,
     * so a canceled gesture leaves no scrim behind even when it was never attached.
     */
    override fun restore() {
        if (attached) {
            host.overlay.remove(scrim)
            attached = false
        }
    }

    /**
     * Re-lays out whenever the host's current size differs from the last layout, so a rotation or
     * split-screen resize grows the scrim with the host instead of leaving the previous page bare.
     */
    private fun ensureShown() {
        if (!attached) {
            host.overlay.add(scrim)
            attached = true
        }
        if (laidOutWidth != host.width || laidOutHeight != host.height) {
            scrim.layout(0, 0, host.width, host.height)
            laidOutWidth = host.width
            laidOutHeight = host.height
        }
    }
}
