# Sơn Hà linh giới — proposed UI language, owner review pending

Five linked screens: hub, current campaign mission, hero roster/detail, formation, daily tasks. This is an isolated presentation prototype with fixture data. It does not replace production screens or constitute approved new balance/copy for hero kits.

Palette: jade #103b38, deep jade #082723, ivory #f4ecd9, ink #28352e, antique bronze #dab978, vermilion #a84435. Headings Georgia / Times with Vietnamese fallback; body system font for legibility. No remote font dependency.
Shapes: floating world actions with correct silhouettes, five circular raised dock actions, 4–5px paper/bronze content frames; tactile 44px minimum controls. Hierarchy: player/resources top, world or content center, action near bottom, persistent dock.
Motion: press100ms; latest-wins view reveal220ms; modal/reward320ms. Immediate DOM state updates, cancellable animation, no delayed navigation queue. Reduced motion disables transitions/reveals. Native dialog focus trap and Escape; returned focus when connected, otherwise main.
States: empty hero role; incomplete daily work leads to current mission; one-shot claimed reward; locked festival explains reason; empty squad disables save. Help and local JSON feedback export. No real persistence, auth or API; reload resets all fixture data.

Asset plan: original GPT Image temple illustration, no baked live text/buttons; reuse canonical hero and artifact art. Current backdrop is one authored illustration, not certified 2.5D separated-layer/parallax production hub. Future production integration after owner approval must bind existing save, resources, router, reward and animation owners rather than transplant fixture logic.

Owner policy: every merge needs explicit approval of a concrete result. No automatic merge, no production game deployment. Existing PR282 stays separate.
