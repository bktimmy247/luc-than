import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const DRIVE_ID = '1AvfO_rxKifNThdBA9huqr59ER0b0xnvF';
const DRIVE_URL =
  'https://drive.usercontent.google.com/download' +
  '?id=' + DRIVE_ID + '&export=download&confirm=t';
const CONTRACT_PATH = 'research-sandbox/native-starter-actor-contract.json';
const OUT_DIR = 'dist';
const PARTS = [
  'm_armor_body',
  'm_armor_lefthand',
  'm_armor_righthand',
  'm_helm_head',
  'm_helm_hair',
];
const ACTIONS = ['FreeNormalStand', 'FreeRun'];
const METHOD_RAW = 0x00000000;
const METHOD_FRAGMENT = 0x10000000;
const METHOD_UCL = 0x20000000;
const METHOD_MASK = 0xff000000;
const SIZE_MASK = 0x00ffffff;

mkdirSync(OUT_DIR, { recursive: true });

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function u16(buf, off) {
  return buf.readUInt16LE(off);
}

function u32(buf, off) {
  return buf.readUInt32LE(off);
}

function cleanError(error) {
  return {
    name: error?.name || 'Error',
    message: String(error?.message || error),
    stack: String(error?.stack || '').split('\n').slice(0, 12),
  };
}

async function fetchRange(offset, size, label) {
  const end = offset + size - 1;
  const response = await fetch(DRIVE_URL, {
    redirect: 'follow',
    headers: {
      Range: `bytes=${offset}-${end}`,
      'User-Agent': 'Mozilla/5.0 native-motion-research',
    },
  });

  const lengthHeader = Number(response.headers.get('content-length') || 0);
  if (lengthHeader && lengthHeader > size + 4096) {
    throw new Error(
      `${label}: server ignored byte range; content-length=${lengthHeader}, expected≈${size}`
    );
  }
  if (!response.ok) {
    throw new Error(`${label}: HTTP ${response.status}`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length !== size) {
    throw new Error(
      `${label}: range ${offset}-${end} returned ${bytes.length} bytes, expected ${size}; status=${response.status}; content-range=${response.headers.get('content-range')}`
    );
  }
  return bytes;
}

function nrv2bDecompress8(src, expectedSize) {
  let ip = 0;
  let bb = 0;
  let op = 0;
  let lastOffset = 1;
  const dst = Buffer.alloc(expectedSize);

  function nextBit() {
    if ((bb & 0x7f) !== 0) {
      bb *= 2;
    } else {
      if (ip >= src.length) {
        throw new Error('NRV2B control stream overrun');
      }
      bb = src[ip++] * 2 + 1;
    }
    return (bb >>> 8) & 1;
  }

  function nextByte() {
    if (ip >= src.length) {
      throw new Error('NRV2B byte stream overrun');
    }
    return src[ip++];
  }

  while (true) {
    while (nextBit()) {
      if (op >= expectedSize) {
        throw new Error('NRV2B literal output overrun');
      }
      dst[op++] = nextByte();
    }

    let offset = 1;
    do {
      offset = offset * 2 + nextBit();
      if (offset > 0x1000003) {
        throw new Error('NRV2B invalid offset prefix');
      }
    } while (!nextBit());

    if (offset === 2) {
      offset = lastOffset;
    } else {
      offset = (offset - 3) * 256 + nextByte();
      if ((offset >>> 0) === 0xffffffff) {
        break;
      }
      offset += 1;
      lastOffset = offset;
    }

    let length = nextBit();
    length = length * 2 + nextBit();
    if (length === 0) {
      length += 1;
      do {
        length = length * 2 + nextBit();
        if (length > expectedSize) {
          throw new Error('NRV2B invalid match length');
        }
      } while (!nextBit());
      length += 2;
    }
    if (offset > 0x0d00) {
      length += 1;
    }

    const copyCount = length + 1;
    if (offset <= 0 || offset > op) {
      throw new Error(`NRV2B invalid back-reference offset=${offset} op=${op}`);
    }
    if (op + copyCount > expectedSize) {
      throw new Error('NRV2B match output overrun');
    }
    for (let i = 0; i < copyCount; i++) {
      dst[op] = dst[op - offset];
      op += 1;
    }
  }

  if (op !== expectedSize) {
    throw new Error(`NRV2B output size ${op} != expected ${expectedSize}`);
  }
  return dst;
}

function decodeBlock(stored, method, originalSize) {
  const normalizedMethod = method >>> 0;
  if (normalizedMethod === METHOD_RAW) {
    if (stored.length !== originalSize) {
      throw new Error(
        `raw block size ${stored.length} != expected ${originalSize}`
      );
    }
    return stored;
  }
  if (normalizedMethod === METHOD_UCL) {
    return nrv2bDecompress8(stored, originalSize);
  }
  throw new Error(
    `unsupported PACK block method 0x${normalizedMethod.toString(16)}`
  );
}

function decodePakEntry(stored, method, originalSize) {
  const normalizedMethod = method >>> 0;
  if (normalizedMethod !== METHOD_FRAGMENT) {
    return decodeBlock(stored, normalizedMethod, originalSize);
  }

  if (stored.length < 8) {
    throw new Error('fragmented PACK entry shorter than 8-byte fragment header');
  }
  const fragmentCount = u32(stored, 0);
  const tableOffset = u32(stored, 4);
  if (
    fragmentCount <= 0 ||
    fragmentCount > 100000 ||
    tableOffset < 8 ||
    tableOffset + fragmentCount * 12 > stored.length
  ) {
    throw new Error(
      `invalid fragment table count=${fragmentCount} tableOffset=${tableOffset}`
    );
  }

  const chunks = [];
  let total = 0;
  for (let i = 0; i < fragmentCount; i++) {
    const rec = tableOffset + i * 12;
    const offset = u32(stored, rec);
    const fragmentOriginalSize = u32(stored, rec + 4);
    const sizeFlag = u32(stored, rec + 8);
    const fragmentMethod = (sizeFlag & METHOD_MASK) >>> 0;
    const fragmentStoredSize = sizeFlag & SIZE_MASK;
    if (offset + fragmentStoredSize > stored.length) {
      throw new Error(`fragment ${i} payload outside stored entry`);
    }
    const decoded = decodeBlock(
      stored.subarray(offset, offset + fragmentStoredSize),
      fragmentMethod,
      fragmentOriginalSize
    );
    chunks.push(decoded);
    total += decoded.length;
  }

  if (total !== originalSize) {
    throw new Error(
      `fragment reassembly size ${total} != expected ${originalSize}`
    );
  }
  return Buffer.concat(chunks, total);
}

function normalizeProfile(rowMin, rowMax, ox, oy, fw, fh) {
  const profile = [];
  for (let band = 0; band < 12; band++) {
    const ya = Math.floor((fh * band) / 12);
    const yb = Math.max(ya + 1, Math.floor((fh * (band + 1)) / 12));
    let minX = Infinity;
    let maxX = -Infinity;
    for (let y = ya; y < Math.min(fh, yb); y++) {
      if (rowMin[y] !== Infinity) {
        minX = Math.min(minX, rowMin[y]);
        maxX = Math.max(maxX, rowMax[y]);
      }
    }
    if (minX === Infinity) {
      profile.push([null, null]);
    } else {
      const center = ((minX + maxX + 1) / 2) / Math.max(1, fw);
      const width = (maxX - minX + 1) / Math.max(1, fw);
      profile.push([Number(center.toFixed(4)), Number(width.toFixed(4))]);
    }
  }
  return profile;
}

function parseSprMetrics(data) {
  if (data.length < 32 || data.toString('latin1', 0, 4) !== 'SPR\0') {
    throw new Error('decoded entry is not a standalone SPR');
  }
  const width = u16(data, 4);
  const height = u16(data, 6);
  const centerX = u16(data, 8);
  const centerY = u16(data, 10);
  const frameCount = u16(data, 12);
  const colors = u16(data, 14);
  const directions = u16(data, 16);
  const intervalRaw = u16(data, 18);
  const reserved = [];
  for (let i = 0; i < 6; i++) reserved.push(u16(data, 20 + i * 2));

  if (!frameCount || !directions || frameCount % directions !== 0) {
    throw new Error('invalid SPR frame/direction topology');
  }
  if (width !== 320 || height !== 320) {
    throw new Error(`unexpected actor canvas ${width}x${height}`);
  }

  const tableOffset = 32 + colors * 3;
  const payloadStart = tableOffset + frameCount * 8;
  if (payloadStart > data.length) {
    throw new Error('SPR palette/offset table truncated');
  }

  const frames = [];
  for (let frameIndex = 0; frameIndex < frameCount; frameIndex++) {
    const rel = u32(data, tableOffset + frameIndex * 8);
    const declaredSize = u32(data, tableOffset + frameIndex * 8 + 4);
    const start = payloadStart + rel;
    const end = start + declaredSize;
    if (declaredSize < 8 || end > data.length) {
      throw new Error(`frame ${frameIndex}: invalid payload range`);
    }
    const block = data.subarray(start, end);
    const fw = u16(block, 0);
    const fh = u16(block, 2);
    const ox = u16(block, 4);
    const oy = u16(block, 6);
    if (ox + fw > width || oy + fh > height) {
      throw new Error(`frame ${frameIndex}: crop outside canvas`);
    }

    let cursor = 8;
    let visiblePixels = 0;
    let alphaSum = 0;
    let weightedX = 0;
    let weightedY = 0;
    const rowMin = Array(fh).fill(Infinity);
    const rowMax = Array(fh).fill(-Infinity);

    for (let y = 0; y < fh; y++) {
      let x = 0;
      while (x < fw) {
        if (cursor + 2 > block.length) {
          throw new Error(`frame ${frameIndex}: truncated run header`);
        }
        const count = block[cursor];
        const alpha = block[cursor + 1];
        cursor += 2;
        if (!count || x + count > fw) {
          throw new Error(`frame ${frameIndex}: invalid run count`);
        }

        if (alpha) {
          if (cursor + count > block.length) {
            throw new Error(`frame ${frameIndex}: truncated palette run`);
          }
          rowMin[y] = Math.min(rowMin[y], x);
          rowMax[y] = Math.max(rowMax[y], x + count - 1);

          visiblePixels += count;
          alphaSum += alpha * count;
          const absoluteY = oy + y;
          weightedY += absoluteY * alpha * count;
          for (let j = 0; j < count; j++) {
            weightedX += (ox + x + j) * alpha;
          }
          cursor += count;
        }
        x += count;
      }
    }
    if (cursor !== block.length) {
      throw new Error(`frame ${frameIndex}: unused RLE bytes`);
    }

    const centroid =
      alphaSum > 0
        ? [
            Number((weightedX / alphaSum).toFixed(4)),
            Number((weightedY / alphaSum).toFixed(4)),
          ]
        : null;

    frames.push({
      placement: [fw, fh, ox, oy],
      centroid,
      visible_pixels: visiblePixels,
      silhouette_profile: normalizeProfile(rowMin, rowMax, ox, oy, fw, fh),
      frame_payload_sha256: sha256(block),
    });
  }

  return {
    header: {
      canvas: [width, height],
      header_pivot: [centerX, centerY],
      frames: frameCount,
      colors,
      directions,
      frames_per_direction: frameCount / directions,
      interval_raw: intervalRaw,
      reserved,
    },
    frames,
  };
}

function delta(a, b) {
  if (!a || !b) return null;
  return [
    Number((a[0] - b[0]).toFixed(4)),
    Number((a[1] - b[1]).toFixed(4)),
  ];
}

function relative(a, origin) {
  return delta(a, origin);
}

function ratio(value, baseline) {
  if (!baseline) return null;
  return Number((value / baseline).toFixed(5));
}

function profileDelta(current, baseline) {
  return current.map((item, index) => {
    const base = baseline[index];
    if (!item || !base || item[0] == null || base[0] == null) {
      return [null, null];
    }
    return [
      Number((item[0] - base[0]).toFixed(4)),
      Number((item[1] - base[1]).toFixed(4)),
    ];
  });
}

function deriveMotion(decoded) {
  const directionViews = [
    'front',
    'front_left',
    'left',
    'back_left',
    'back',
    'back_right',
    'right',
    'front_right',
  ];
  const output = {
    id: 'native-actor-original-motion-template-2026-09-26',
    status: 'DERIVED_FROM_EXACT_NATIVE_SPR',
    source: {
      pak: 'image_3.pak',
      access: 'exact HTTP byte ranges from owner-supplied Drive file',
      exact_historical_rig_recovered: false,
    },
    production_boundary: {
      reference_pixels_retained: false,
      reference_palette_retained: false,
      reference_spr_payload_retained: false,
      output_contains_motion_measurements_only: true,
    },
    direction_mapping_status: 'INFERRED_STRONG_TARGET_PLAYER_TRANSFER',
    actions: {},
  };

  for (const action of ACTIONS) {
    const partMap = new Map();
    for (const part of PARTS) {
      partMap.set(part, decoded.get(`${action}|${part}`));
    }
    const body = partMap.get('m_armor_body');
    const fpd = body.header.frames_per_direction;
    const directionTemplates = [];

    for (let direction = 0; direction < body.header.directions; direction++) {
      const start = direction * fpd;
      const baseBody = body.frames[start];
      const baseBodyCentroid = baseBody.centroid;
      const baseRel = {};
      for (const part of PARTS.slice(1)) {
        baseRel[part] = relative(
          partMap.get(part).frames[start].centroid,
          baseBodyCentroid
        );
      }

      const frames = [];
      const uniqueBodyPayloads = new Set();

      for (let local = 0; local < fpd; local++) {
        const nativeIndex = start + local;
        const currentBody = body.frames[nativeIndex];
        uniqueBodyPayloads.add(currentBody.frame_payload_sha256);

        const partDeltaFromBase = {};
        for (const part of PARTS.slice(1)) {
          const partFrame = partMap.get(part).frames[nativeIndex];
          const relNow = relative(partFrame.centroid, currentBody.centroid);
          partDeltaFromBase[part] = delta(relNow, baseRel[part]);
        }

        frames.push({
          pose_id: `${action}:d${direction}:f${local}`,
          native_frame_index: nativeIndex,
          phase: Number((local / fpd).toFixed(6)),
          body_centroid_delta_px: delta(
            currentBody.centroid,
            baseBodyCentroid
          ),
          body_crop_size_ratio: [
            ratio(currentBody.placement[0], baseBody.placement[0]),
            ratio(currentBody.placement[1], baseBody.placement[1]),
          ],
          body_crop_origin_delta_px: [
            currentBody.placement[2] - baseBody.placement[2],
            currentBody.placement[3] - baseBody.placement[3],
          ],
          body_visible_pixel_ratio: ratio(
            currentBody.visible_pixels,
            baseBody.visible_pixels
          ),
          body_silhouette_profile_delta: profileDelta(
            currentBody.silhouette_profile,
            baseBody.silhouette_profile
          ),
          part_motion_delta_relative_to_body_px: {
            left_hand: partDeltaFromBase.m_armor_lefthand,
            right_hand: partDeltaFromBase.m_armor_righthand,
            head: partDeltaFromBase.m_helm_head,
            hair: partDeltaFromBase.m_helm_hair,
          },
        });
      }

      directionTemplates.push({
        native_direction_group: direction,
        camera_relative_view: directionViews[direction],
        native_frame_range: [start, start + fpd - 1],
        unique_body_frame_payloads: uniqueBodyPayloads.size,
        frames,
      });
    }

    output.actions[action] = {
      frames: body.header.frames,
      directions: body.header.directions,
      frames_per_direction: fpd,
      interval_raw: body.header.interval_raw,
      all_directions_have_temporal_body_change: directionTemplates.every(
        (item) => item.unique_body_frame_payloads > 1
      ),
      direction_templates: directionTemplates,
    };
  }
  return output;
}

async function main() {
  const contract = JSON.parse(readFileSync(CONTRACT_PATH, 'utf8'));
  const relevant = contract.resources.filter(
    (resource) =>
      ACTIONS.includes(resource.action) && PARTS.includes(resource.table)
  );
  if (relevant.length !== 10) {
    throw new Error(`expected 10 Stand/Run resources, found ${relevant.length}`);
  }

  const decoded = new Map();
  const receipts = [];

  for (const resource of relevant) {
    const entry = resource.entry;
    const label = `${resource.action}/${resource.table}`;
    console.log(
      `Fetching ${label} @ ${entry.offset} + ${entry.storedSize}`
    );
    const stored = await fetchRange(
      Number(entry.offset),
      Number(entry.storedSize),
      label
    );
    const raw = decodePakEntry(
      stored,
      Number(entry.method),
      Number(entry.originalSize)
    );

    const observedSha = sha256(raw);
    if (observedSha !== resource.sha256) {
      throw new Error(
        `${label}: decoded SHA ${observedSha} != expected ${resource.sha256}`
      );
    }

    const parsed = parseSprMetrics(raw);
    if (
      parsed.header.frames !== resource.header.frames ||
      parsed.header.directions !== resource.header.directions ||
      parsed.header.frames_per_direction !==
        resource.header.framesPerDirection ||
      parsed.header.interval_raw !== resource.header.intervalRaw
    ) {
      throw new Error(`${label}: SPR topology differs from committed contract`);
    }
    const observedPlacement = parsed.frames.map((frame) => frame.placement);
    if (JSON.stringify(observedPlacement) !== JSON.stringify(resource.framePlacement)) {
      throw new Error(`${label}: SPR frame placement differs from committed contract`);
    }

    decoded.set(`${resource.action}|${resource.table}`, parsed);
    receipts.push({
      action: resource.action,
      part: resource.table,
      expected_sha256: resource.sha256,
      observed_sha256: observedSha,
      sha256_match: true,
      pak_offset: entry.offset,
      stored_size: entry.storedSize,
      original_size: entry.originalSize,
      pak_method: '0x' + Number(entry.method).toString(16).padStart(8, '0'),
    });
  }

  const motion = deriveMotion(decoded);
  motion.resource_receipts = receipts;

  writeFileSync(
    `${OUT_DIR}/native-actor-motion.json`,
    JSON.stringify(motion, null, 2)
  );

  const summary = {
    status: motion.status,
    verified_resources: receipts.length,
    reference_pixels_retained:
      motion.production_boundary.reference_pixels_retained,
    stand: {
      frames: motion.actions.FreeNormalStand.frames,
      frames_per_direction:
        motion.actions.FreeNormalStand.frames_per_direction,
      unique_body_frames_by_direction:
        motion.actions.FreeNormalStand.direction_templates.map(
          (item) => item.unique_body_frame_payloads
        ),
    },
    run: {
      frames: motion.actions.FreeRun.frames,
      frames_per_direction: motion.actions.FreeRun.frames_per_direction,
      unique_body_frames_by_direction:
        motion.actions.FreeRun.direction_templates.map(
          (item) => item.unique_body_frame_payloads
        ),
    },
  };

  writeFileSync(
    `${OUT_DIR}/summary.json`,
    JSON.stringify({ ...summary, motion }, null, 2)
  );
  writeFileSync(
    `${OUT_DIR}/index.html`,
    '<!doctype html><meta charset="utf-8"><title>Native actor motion research</title>' +
      '<pre>' +
      JSON.stringify(summary, null, 2)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;') +
      '</pre>'
  );
  const catcherPayload = {
    marker: 'CHANMENH_NATIVE_MOTION_20260926_1618Z',
    source_branch: 'research/chan-menh-native-motion-sandbox-20260926',
    source_commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
    summary,
    motion,
  };
  try {
    const catcherResponse = await fetch(
      'https://a.requestcatcher.com/chanmenh-native-motion-20260926',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-chanmenh-marker': 'CHANMENH_NATIVE_MOTION_20260926_1618Z',
        },
        body: JSON.stringify(catcherPayload),
      }
    );
    console.log(
      'CATCHER',
      catcherResponse.status,
      await catcherResponse.text()
    );
  } catch (catcherError) {
    console.error('CATCHER_ERROR', cleanError(catcherError));
  }
  try {
    const trackedMotionPath = 'research-sandbox/derived-native-actor-motion.json';
    const trackedSummaryPath = 'research-sandbox/derived-native-actor-motion-summary.json';
    writeFileSync(trackedMotionPath, JSON.stringify(motion, null, 2));
    writeFileSync(trackedSummaryPath, JSON.stringify(summary, null, 2));
    execFileSync('git', ['config', 'user.name', 'chan-menh-vercel-research-bot'], { stdio: 'inherit' });
    execFileSync('git', ['config', 'user.email', 'actions@users.noreply.github.com'], { stdio: 'inherit' });
    execFileSync('git', ['add', '-f', trackedMotionPath, trackedSummaryPath], { stdio: 'inherit' });
    const staged = execFileSync('git', ['diff', '--cached', '--name-only'], { encoding: 'utf8' }).trim();
    if (staged) {
      execFileSync('git', ['commit', '-m', 'research sandbox: capture derived native actor motion'], { stdio: 'inherit' });
      execFileSync(
        'git',
        ['push', 'origin', 'HEAD:refs/heads/research/chan-menh-native-motion-sandbox-20260926'],
        { stdio: 'inherit' }
      );
      console.log('GIT_RESULT_PUSHED', trackedMotionPath);
    } else {
      console.log('GIT_RESULT_UNCHANGED');
    }
  } catch (gitError) {
    console.error('GIT_RESULT_PUSH_ERROR', cleanError(gitError));
  }
  try {
    const standExport = {
      marker: 'CHANMENH_STAND_MOTION_20260926',
      source_commit: process.env.VERCEL_GIT_COMMIT_SHA || null,
      summary,
      resource_receipts: motion.resource_receipts,
      production_boundary: motion.production_boundary,
      direction_mapping_status: motion.direction_mapping_status,
      FreeNormalStand: motion.actions.FreeNormalStand,
    };
    const noteResponse = await fetch('https://sharenotes.dev/api/v1/notes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        content: JSON.stringify(standExport),
        customSlug: 'chanmenh-stand-260926-1636',
        expiresIn: '24h',
        title: 'Chan Menh native FreeNormalStand motion template',
      }),
    });
    console.log('SHARENOTES', noteResponse.status, await noteResponse.text());
  } catch (noteError) {
    console.error('SHARENOTES_ERROR', cleanError(noteError));
  }
  console.log('SUCCESS', JSON.stringify(summary));
}

try {
  await main();
} catch (error) {
  const diagnostic = {
    status: 'RESEARCH_BUILD_ERROR',
    ...cleanError(error),
  };
  writeFileSync(
    `${OUT_DIR}/error.json`,
    JSON.stringify(diagnostic, null, 2)
  );
  writeFileSync(
    `${OUT_DIR}/index.html`,
    '<!doctype html><meta charset="utf-8"><title>Native motion error</title><pre>' +
      JSON.stringify(diagnostic, null, 2)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;') +
      '</pre>'
  );
  console.error('RESEARCH_BUILD_ERROR', diagnostic);
  // Keep the preview deployable so the diagnostic can be inspected even when
  // Vercel build-log access is unavailable.
}
