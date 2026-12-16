"""Derives the default safety limits of the engine from the limits measurement.

Usage, from the repository root, after `pnpm nx run sim-engine:measure-limits`:

    python3 -I libs/sim-engine/measurements/limits/compute_limits.py \
        libs/sim-engine/test-output/limits-measurement

Reads one JSON per environment (Node and each browser) and prints the steps per
second of each reference plant, the bytes per log event, per held part, per
slice and per replication, the defaults of `eventCount` and `sliceCount` by the
formulas of the sub-plan 9 plan, the Node budget of the long test and the
weight of the truncated normal. A megabyte is 10^6 bytes.
"""

import glob
import json
import math
import os
import statistics
import sys

MEGABYTE = 1_000_000
BUDGET_SEC = 30
BUDGET_BYTES = 100 * MEGABYTE
MIN_REPLICATION_COUNT = 5
MAX_REPLICATION_COUNT = 100
LONG_TEST_MARGIN = 1.5


def floor_two_figures(name, value):
    """Rounds down to two significant figures; stops when the value is not positive."""
    if value <= 0:
        sys.exit(f"{name} is {value:,.0f}: the budget does not fit the reference plants.")

    exponent = math.floor(math.log10(value)) - 1

    return math.floor(value / 10**exponent) * 10**exponent


def steps_per_sec(timing):
    """Steps per second of a timed replication, from the median time."""
    return timing["stepCount"] / statistics.median(timing["elapsedMs"]) * 1000


def limit_slices(run):
    """Slices as the slice limit counts them: replications times minutes."""
    return run["replicationCount"] * math.ceil(run["durationSec"] / 60)


def plant_bytes(plant):
    """Bytes per log event, per held part, per slice and per replication."""
    short, long = plant["runs"]
    per_part = (long["stateBytes"] - short["stateBytes"]) / (
        long["partCount"] - short["partCount"]
    )
    rest = [run["resultBytes"] - run["stateBytes"] for run in (short, long)]
    per_slice = (rest[1] - rest[0]) / (limit_slices(long) - limit_slices(short))
    fixed = (
        rest[0]
        - per_slice * limit_slices(short)
        + short["stateBytes"]
        - per_part * short["partCount"]
    ) / short["replicationCount"]

    return {
        "log": plant["log"]["bytes"] / plant["log"]["eventCount"],
        "part": per_part,
        "slice": per_slice,
        "fixed": fixed,
    }


def read_measurements(folder):
    """Reads every measurement of the folder; stops when Node or the browsers are missing."""
    measurements = []

    for path in sorted(glob.glob(os.path.join(folder, "*.json"))):
        with open(path) as file:
            measurements.append(json.load(file))

    environments = [m["environment"] for m in measurements]

    if not any(env.startswith("node") for env in environments):
        sys.exit(f"No Node measurement in {folder}: run the node project of measure-limits.")

    if all(env.startswith("node") for env in environments):
        sys.exit(f"No browser measurement in {folder}: run the browser project of measure-limits.")

    return measurements


def main(folder):
    measurements = read_measurements(folder)
    rates = {
        (m["environment"], name): steps_per_sec(plant["replication"])
        for m in measurements
        for name, plant in m["plants"].items()
    }

    print("Steps per second (median time):")
    for m in measurements:
        cells = " ".join(
            f"{name}={rates[(m['environment'], name)]:>9,.0f}" for name in m["plants"]
        )
        print(f"  {m['environment']:16} {cells}  ({m['details']})")

    (slowest_env, slowest_plant), lowest_rate = min(rates.items(), key=lambda kv: kv[1])
    node = next(m["environment"] for m in measurements if m["environment"].startswith("node"))
    browsers = [m["environment"] for m in measurements if m["environment"] != node]
    slowest_browser = min(browsers, key=lambda env: rates[(env, slowest_plant)])
    browser_to_node = rates[(slowest_browser, slowest_plant)] / rates[(node, slowest_plant)]
    print(f"Lowest rate: {lowest_rate:,.0f}/s ({slowest_env}, {slowest_plant})")
    print(
        f"Long test budget in Node: {BUDGET_SEC} s x {browser_to_node:.3f} "
        f"({slowest_browser} / {node} on {slowest_plant}) x {LONG_TEST_MARGIN} "
        f"= {BUDGET_SEC * browser_to_node * LONG_TEST_MARGIN:.1f} s"
    )

    sizes = {name: plant_bytes(plant) for name, plant in measurements[0]["plants"].items()}

    for m in measurements[1:]:
        if any(plant_bytes(plant) != sizes[name] for name, plant in m["plants"].items()):
            sys.exit(
                f"The result bytes of {m['environment']} differ from those of "
                f"{measurements[0]['environment']}: the engine is not deterministic."
            )
    print("Bytes of JSON: log event, held part, slice, fixed per replication:")
    for name, size in sizes.items():
        print(
            f"  {name:6} {size['log']:7.1f} {size['part']:7.1f} "
            f"{size['slice']:7.1f} {size['fixed']:10,.0f}"
        )

    worst = {key: max(size[key] for size in sizes.values()) for key in sizes["demo"]}
    by_time = BUDGET_SEC * lowest_rate
    by_log = MIN_REPLICATION_COUNT * BUDGET_BYTES / worst["log"]
    by_parts = BUDGET_BYTES / worst["part"]
    slices = (BUDGET_BYTES - MAX_REPLICATION_COUNT * worst["fixed"]) / worst["slice"]
    print(
        f"eventCount: min(time {by_time:,.0f}, log {by_log:,.0f}, "
        f"held parts {by_parts:,.0f}) -> "
        f"{floor_two_figures('eventCount', min(by_time, by_log, by_parts)):,}"
    )
    print(f"sliceCount: {slices:,.0f} -> {floor_two_figures('sliceCount', slices):,}")

    print("Truncated normal weight, per step, 72 h of the demo plant:")
    for m in measurements:
        pair = m["truncatedNormal"]
        per_step = {
            key: statistics.median(timing["elapsedMs"]) / timing["stepCount"]
            for key, timing in pair.items()
        }
        print(f"  {m['environment']:16} {per_step['truncatedNormal'] / per_step['fixed'] - 1:+.0%}")


if __name__ == "__main__":
    main(sys.argv[1])
