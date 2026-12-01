# Animation guide

The hero is a sticky viewport within a configurable scroll distance. `website/hero.js` maps native scroll progress to opacity and scale for three photographic scenes. Scrolling backwards uses the same calculation, so the sequence reverses. Focal points, scroll distance and transition duration come from validated content.

On screens 600 px wide or less and when reduced motion is requested, all scenes appear in normal document flow. Navigation remains fixed. The previous Three.js scene is retained as source reference but is not included in the new build.

The About photographs crossfade at the configured interval and duration. Previous, Next and Pause controls are available. The timer stops while the user hovers, focuses a control or hides the tab. Reduced-motion mode starts paused and uses no fade.

The client gallery uses a measured repeating photo set for a continuous loop. Speed is configured in pixels per second; the second desktop row moves in the opposite direction. Focus, explicit pause, optional hover pause and hidden-tab pause stop motion. Mobile and reduced-motion views use horizontal manual scrolling with no automatic animation. Empty galleries show a message; one photograph remains static.

Selected Projects uses a separate native scroll sequence. A sticky viewport is contained by a configurable section height, so entering pins the scene and leaving releases it. `website/projects.js` maps scroll progress to each photograph's depth, scale and opacity and to its caption, making reverse scrolling deterministic. Studio controls the base photo dimensions, foreground scale, perspective, depth spacing, scroll distance, transition range, fade and caption transitions. The initial foreground scale is 1.5. Mobile, reduced-motion and no-JavaScript views show readable project cards in document flow; no automatic slideshow runs.

Vision uses a separate scroll sequence after Selected Projects. Its visual headlines and photographs crossfade and shift with native scroll progress; reverse scrolling restores earlier scenes. Scroll distance, transition range and image width come from validated content. The complete official statements and purpose remain in ordinary HTML below the visual sequence. Mobile, reduced-motion and no-JavaScript layouts stack visible scenes in document flow.

Team reuses the same `website/carousel-loop.js` measurement and pause mechanism as Clients. Desktop portraits move at the configured pixels per second and loop across a duplicate measured set. The explicit button, focus, optional hover and hidden-tab states pause movement. Mobile, reduced-motion and no-JavaScript views expose a manually scrollable row. Zero members show an empty state and one member stays static.
