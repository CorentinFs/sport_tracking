from __future__ import annotations

from pathlib import Path

from services import parse_activities_from_tcx_file


def main() -> None:
    project_root = Path(__file__).resolve().parent.parent
    resources_dir = project_root / "resources"

    tcx_files = sorted(resources_dir.glob("*.tcx"))
    if not tcx_files:
        print(f"Aucun fichier .tcx trouve dans: {resources_dir}")
        return

    print(f"{len(tcx_files)} fichier(s) TCX detecte(s) dans {resources_dir}")

    for tcx_file in tcx_files:
        activities = parse_activities_from_tcx_file(str(tcx_file))
        activity_count = len(activities.activities)
        lap_count = sum(len(activity.laps) for activity in activities.activities)
        trackpoint_count = sum(
            len(lap.track.trackpoints)
            for activity in activities.activities
            for lap in activity.laps
            if lap.track is not None
        )

        print("-" * 60)
        print(f"Fichier: {tcx_file.name}")
        print(f"Activities: {activity_count}")
        print(f"Laps: {lap_count}")
        print(f"Trackpoints: {trackpoint_count}")


if __name__ == "__main__":
    main()
