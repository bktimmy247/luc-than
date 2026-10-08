# iOS silent-switch playback — 2026-10-08

Baseline main 3a8cab7. Source review draft; physical iPhone and deployment not certified.

User requests all-screen art cleanup including login video, iPhone silent-switch audio, and missing ATK in first AFK encounter. This patch handles audio only; art and AFK remain open, do not mark the whole request complete.

Shared HonVietAudio unlock selects navigator.audioSession.type=playback when supported, before resume. Unsupported or rejected setters fail open. Existing shared device, volume/mute and lifecycle ownership remain. No microphone use or silent looping media workaround.

RED: new playback test failed auto != playback, prior 12 and unsupported API test passed after fetching the existing BGM harness dependency. GREEN: 14/14 focused tests. Full build/browser workflow pending. Physical iPhone Ring/Silent listening NOT_RUN.

Source: https://bugs.webkit.org/show_bug.cgi?id=237322 comment 6 (WebKit, iOS 17+).

Art audit: owner's IMG_7721 shows the tower/citadel, not daylight-v3233 street. Live HTML references assets/hub/background-v3240/vietnamese-cloud-citadel.lossless-v1.webp and assets/hub/foreground-v3240/vietnamese-gateway-foreground.lossless-v1.webp; repo originals are the matching PNGs. Login uses assets/ui/auth/login-bg.mp4. Prior generated street preview rejected; never integrate it. Need map every active screen and keep live text/click targets, hero identity, alpha and image/video coherence.

AFK: main/live drawScene holds farmTime when attack/VFX pages aren't ready; first-afk-vfx tests cover that hold only. Report still unresolved. Need actual first-entry sequence/actors and rendered frame evidence; do not call it fixed from existing tests.
