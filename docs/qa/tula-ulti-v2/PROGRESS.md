STATUS: DONE - owner revision 2 + big-wheel mirror fill (17/12) implemented, tests 11/11 pass, hero-doctor PASS, 1x mirror demo recorded, committed.

# Tu La ultimate - big-wheel mirror fill (17/12/2026)

- [x] vfx-ultimate big wheel runs into its own cell border (frames 0..3 of the clip); new `AUTHORED_VFX_MIRROR` + `authoredVfxMirrorFill` mirror the visible part about the disc axis and clip to the disc, so the wheel reads as a whole round disc (no straight seam)
- [x] opt-in per hero|clip (`nghiep-hoa-tu-la|vfx-ultimate`), other heroes/clips take no new path; `battle.html` resynced
- [x] tests: `tests/tula-wheel-ult.test.mjs` 11 pass / 0 fail (run 16/12); hero-doctor `HERO DOCTOR PASS` (17/12 14:18)
- [x] 1x demo re-recorded: `tula-wheels-mirror.mp4` (1280x720, 30 fps, 10.23 s, 307 frames, 1.88 MB), report errors [], 510 captured frames, 37 probes
- [x] stills charge/orbit/hit/roll/roll2/vanish/aftermath; demo3-* copied to workspace projects/tula-ulti-v2
- [x] old tula-wheels-1x* recording + scratch moved to C:\lt\_scratch_tula-ulti2; git status clean after commit

Not verified: 3x speed, mobile, audio sync. Known cosmetic: the fire trail sprite still shows a soft rectangular edge (not the wheel).

# Tu La ultimate - revision 2 progress (16/12/2026)

- [x] lunge.mode:"step" + authoredStepAnchor: short step to just in front of our own front row, no dash into enemies
- [x] exactly 6 wheels, one-by-one launch removes the wheel from the orbit (6->5->4->3->2->1->0), no respawn
- [x] no return/back phase; wheel fades at the far end of the enemy line and is gone ("tan luon")
- [x] tests updated + 2 new tests: 10 pass / 0 fail
- [x] hero-doctor: HERO DOCTOR PASS
- [x] 1x demo re-recorded (1280x720 30 fps 10.27 s, 308 frames, report errors []), copied to workspace projects/tula-ulti-v2/demo2-*
- [x] scratch moved out to C:\lt\_scratch_tula-ulti2; git status clean after commit

Not done / not verified: 3x speed, mobile, audio sync.
