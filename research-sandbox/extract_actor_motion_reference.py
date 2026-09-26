#!/usr/bin/env python3
"""Derive a pixel-free motion template from exact native actor SPRs in image_3.pak.

Research only. The tool verifies reference SPR SHA-256 values from the committed
contract and emits motion measurements. It never writes reference pixels.
"""
from __future__ import annotations
import argparse
import ctypes
import ctypes.util
import hashlib
import json
import struct
from pathlib import Path

PARTS = (
    "m_armor_body",
    "m_armor_lefthand",
    "m_armor_righthand",
    "m_helm_head",
    "m_helm_hair",
)
ACTIONS = ("FreeNormalStand", "FreeRun")
METHOD_RAW = 0x00000000
METHOD_FRAGMENT = 0x10000000
METHOD_UCL = 0x20000000
METHOD_MASK = 0xFF000000
SIZE_MASK = 0x00FFFFFF


class Ucl:
    def __init__(self):
        name = ctypes.util.find_library("ucl") or "libucl.so.1"
        self.lib = ctypes.CDLL(name)
        self.fn = self.lib.ucl_nrv2b_decompress_8
        self.fn.argtypes = [
            ctypes.POINTER(ctypes.c_ubyte),
            ctypes.c_uint,
            ctypes.POINTER(ctypes.c_ubyte),
            ctypes.POINTER(ctypes.c_uint),
            ctypes.c_void_p,
        ]
        self.fn.restype = ctypes.c_int

    def decompress(self, source: bytes, expected: int) -> bytes:
        src = (ctypes.c_ubyte * len(source)).from_buffer_copy(source)
        dst = (ctypes.c_ubyte * expected)()
        dst_len = ctypes.c_uint(expected)
        rc = self.fn(src, len(source), dst, ctypes.byref(dst_len), None)
        if rc != 0 or dst_len.value != expected:
            raise ValueError(
                f"UCL decode rc={rc} len={dst_len.value} expected={expected}"
            )
        return bytes(dst)


def decode_block(source: bytes, method: int, expected: int, ucl: Ucl | None) -> bytes:
    if method == METHOD_RAW:
        if len(source) != expected:
            raise ValueError(f"raw size {len(source)} != {expected}")
        return source
    if method == METHOD_UCL:
        if ucl is None:
            raise ValueError("UCL runtime required")
        return ucl.decompress(source, expected)
    raise ValueError(f"unsupported block method 0x{method:08x}")


def decode_entry(source: bytes, method: int, expected: int, ucl: Ucl | None) -> bytes:
    if method != METHOD_FRAGMENT:
        return decode_block(source, method, expected, ucl)
    if len(source) < 8:
        raise ValueError("short fragment entry")
    count, table_offset = struct.unpack_from("<II", source, 0)
    if (
        not 0 < count < 100000
        or table_offset < 8
        or table_offset + count * 12 > len(source)
    ):
        raise ValueError("invalid fragment table")
    out = bytearray()
    for index in range(count):
        offset, original_size, size_flag = struct.unpack_from(
            "<III", source, table_offset + index * 12
        )
        fragment_method = size_flag & METHOD_MASK
        stored_size = size_flag & SIZE_MASK
        if offset + stored_size > len(source):
            raise ValueError(f"fragment {index} out of range")
        out.extend(
            decode_block(
                source[offset:offset + stored_size],
                fragment_method,
                original_size,
                ucl,
            )
        )
    if len(out) != expected:
        raise ValueError(f"fragment result {len(out)} != {expected}")
    return bytes(out)


def parse_spr_alpha(data: bytes):
    if len(data) < 32 or data[:4] != b"SPR\0":
        raise ValueError("not SPR")
    width, height, cx, cy, frame_count, colors, directions, interval, *reserved = (
        struct.unpack_from("<14H", data, 4)
    )
    table_offset = 32 + colors * 3
    payload_offset = table_offset + frame_count * 8
    if payload_offset > len(data) or not directions or frame_count % directions:
        raise ValueError("bad SPR topology")

    frames = []
    for frame_index in range(frame_count):
        rel, declared_size = struct.unpack_from(
            "<II", data, table_offset + frame_index * 8
        )
        block = data[payload_offset + rel:payload_offset + rel + declared_size]
        if len(block) != declared_size or declared_size < 8:
            raise ValueError(f"frame {frame_index} range")
        fw, fh, ox, oy = struct.unpack_from("<4H", block, 0)
        if ox + fw > width or oy + fh > height:
            raise ValueError(f"frame {frame_index} placement")
        cursor = 8
        alpha = bytearray(width * height)
        for row in range(fh):
            x = 0
            while x < fw:
                if cursor + 2 > len(block):
                    raise ValueError(f"frame {frame_index} truncated")
                count, alpha_value = block[cursor], block[cursor + 1]
                cursor += 2
                if count == 0 or x + count > fw:
                    raise ValueError(f"frame {frame_index} run")
                if alpha_value:
                    if cursor + count > len(block):
                        raise ValueError(f"frame {frame_index} palette")
                    cursor += count
                    start = (oy + row) * width + ox + x
                    alpha[start:start + count] = bytes([alpha_value]) * count
                x += count
        if cursor != len(block):
            raise ValueError(f"frame {frame_index} trailing bytes")
        frames.append({"placement": [fw, fh, ox, oy], "alpha": alpha})

    header = {
        "canvas": [width, height],
        "pivot": [cx, cy],
        "frames": frame_count,
        "colors": colors,
        "directions": directions,
        "frames_per_direction": frame_count // directions,
        "interval_raw": interval,
        "reserved": reserved,
    }
    return header, frames


def metrics(alpha: bytearray, width: int, height: int) -> dict:
    xs = []
    ys = []
    weighted_x = weighted_y = alpha_sum = 0
    for index, value in enumerate(alpha):
        if not value:
            continue
        y, x = divmod(index, width)
        xs.append(x)
        ys.append(y)
        alpha_sum += value
        weighted_x += x * value
        weighted_y += y * value

    if not xs:
        return {
            "bbox": None,
            "centroid": None,
            "visible_pixels": 0,
            "silhouette_profile": [],
            "alpha_hash": hashlib.sha256(alpha).hexdigest(),
        }

    x0, x1 = min(xs), max(xs) + 1
    y0, y1 = min(ys), max(ys) + 1
    box_width = max(1, x1 - x0)
    box_height = max(1, y1 - y0)

    profile = []
    for band in range(12):
        ya = y0 + (box_height * band) // 12
        yb = y0 + (box_height * (band + 1)) // 12
        band_x = []
        for y in range(ya, max(ya + 1, yb)):
            row = y * width
            for x in range(x0, x1):
                if alpha[row + x]:
                    band_x.append(x)
        if band_x:
            low, high = min(band_x), max(band_x) + 1
            profile.append(
                [
                    round((((low + high) / 2) - x0) / box_width, 4),
                    round((high - low) / box_width, 4),
                ]
            )
        else:
            profile.append([None, None])

    return {
        "bbox": [x0, y0, x1, y1],
        "centroid": [
            round(weighted_x / alpha_sum, 4),
            round(weighted_y / alpha_sum, 4),
        ],
        "visible_pixels": len(xs),
        "silhouette_profile": profile,
        "alpha_hash": hashlib.sha256(alpha).hexdigest(),
    }


def subtract(a, b):
    if a is None or b is None:
        return None
    return [round(a[0] - b[0], 4), round(a[1] - b[1], 4)]


def derive(resources: dict) -> dict:
    result = {
        "id": "native-actor-original-motion-template-2026-09-26",
        "status": "DERIVED_FROM_EXACT_NATIVE_SPR",
        "reference_pixels_retained": False,
        "historical_rig_required": False,
        "parts": list(PARTS),
        "actions": {},
    }

    for action in ACTIONS:
        parts = {part: resources[(action, part)] for part in PARTS}
        header = parts[PARTS[0]][0]
        frames_per_direction = header["frames_per_direction"]
        direction_templates = []

        for direction in range(header["directions"]):
            start = direction * frames_per_direction
            base = {
                part: metrics(
                    parts[part][1][start]["alpha"],
                    *header["canvas"],
                )
                for part in PARTS
            }
            base_body = base["m_armor_body"]["centroid"]
            frames = []

            for local_index, native_index in enumerate(
                range(start, start + frames_per_direction)
            ):
                part_metrics = {
                    part: metrics(
                        parts[part][1][native_index]["alpha"],
                        *header["canvas"],
                    )
                    for part in PARTS
                }
                body_centroid = part_metrics["m_armor_body"]["centroid"]
                frames.append(
                    {
                        "frame": local_index,
                        "native_index": native_index,
                        "phase": round(local_index / frames_per_direction, 6),
                        "body_centroid_delta": subtract(
                            body_centroid, base_body
                        ),
                        "left_hand_relative_to_body": subtract(
                            part_metrics["m_armor_lefthand"]["centroid"],
                            body_centroid,
                        ),
                        "right_hand_relative_to_body": subtract(
                            part_metrics["m_armor_righthand"]["centroid"],
                            body_centroid,
                        ),
                        "head_relative_to_body": subtract(
                            part_metrics["m_helm_head"]["centroid"],
                            body_centroid,
                        ),
                        "hair_relative_to_body": subtract(
                            part_metrics["m_helm_hair"]["centroid"],
                            body_centroid,
                        ),
                        "body_bbox": part_metrics["m_armor_body"]["bbox"],
                        "body_silhouette_profile": part_metrics[
                            "m_armor_body"
                        ]["silhouette_profile"],
                        "body_alpha_hash": part_metrics["m_armor_body"][
                            "alpha_hash"
                        ],
                    }
                )

            direction_templates.append(
                {
                    "native_direction_group": direction,
                    "native_frame_range": [
                        start,
                        start + frames_per_direction - 1,
                    ],
                    "unique_body_frames": len(
                        {frame["body_alpha_hash"] for frame in frames}
                    ),
                    "frames": frames,
                }
            )

        result["actions"][action] = {
            "frames": header["frames"],
            "directions": header["directions"],
            "frames_per_direction": frames_per_direction,
            "interval_raw": header["interval_raw"],
            "direction_templates": direction_templates,
        }

    return result


def load_from_pak(pak_path: Path, contract: dict) -> dict:
    ucl = Ucl()
    resources = {}
    receipts = []

    with pak_path.open("rb") as pak:
        if pak.read(4) != b"PACK":
            raise ValueError("not PACK")

        for resource in contract["resources"]:
            action = resource.get("action")
            part = resource.get("table")
            if action not in ACTIONS or part not in PARTS:
                continue

            entry = resource["entry"]
            pak.seek(entry["offset"])
            stored = pak.read(entry["storedSize"])
            if len(stored) != entry["storedSize"]:
                raise ValueError(f"{action}/{part}: short stored entry")

            raw = decode_entry(
                stored,
                entry["method"],
                entry["originalSize"],
                ucl,
            )
            observed_sha = hashlib.sha256(raw).hexdigest()
            if observed_sha != resource["sha256"]:
                raise ValueError(
                    f"{action}/{part}: SHA {observed_sha} "
                    f"!= {resource['sha256']}"
                )

            header, frames = parse_spr_alpha(raw)
            expected = resource["header"]
            if (
                header["frames"] != expected["frames"]
                or header["directions"] != expected["directions"]
                or header["frames_per_direction"]
                != expected["framesPerDirection"]
            ):
                raise ValueError(f"{action}/{part}: topology mismatch")
            if [frame["placement"] for frame in frames] != resource["framePlacement"]:
                raise ValueError(f"{action}/{part}: placement mismatch")

            resources[(action, part)] = (header, frames)
            receipts.append(
                {
                    "action": action,
                    "part": part,
                    "sha256": observed_sha,
                    "sha256_match": True,
                }
            )

    if len(resources) != 10:
        raise ValueError(f"expected 10 resources, got {len(resources)}")

    output = derive(resources)
    output["resource_receipts"] = receipts
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pak", type=Path, required=True)
    parser.add_argument("--contract", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    result = load_from_pak(
        args.pak,
        json.loads(args.contract.read_text()),
    )
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, indent=2))
    print(
        json.dumps(
            {
                "status": result["status"],
                "resources": len(result["resource_receipts"]),
                "stand_frames": result["actions"]["FreeNormalStand"]["frames"],
                "run_frames": result["actions"]["FreeRun"]["frames"],
            }
        )
    )


if __name__ == "__main__":
    main()
