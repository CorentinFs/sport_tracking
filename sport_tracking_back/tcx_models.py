try:
    from .bean.tcx_beans import (
        Activities,
        Activity,
        Creator,
        HeartRateBpm,
        Lap,
        LapExtensionLX,
        LapExtensions,
        Position,
        Track,
        Trackpoint,
        TrackpointExtensionTPX,
        TrackpointExtensions,
        Version,
    )
    from .services.tcx_parser import parse_activities_element, parse_activities_from_tcx_file
except ImportError:  # pragma: no cover
    from bean.tcx_beans import (
        Activities,
        Activity,
        Creator,
        HeartRateBpm,
        Lap,
        LapExtensionLX,
        LapExtensions,
        Position,
        Track,
        Trackpoint,
        TrackpointExtensionTPX,
        TrackpointExtensions,
        Version,
    )
    from services.tcx_parser import parse_activities_element, parse_activities_from_tcx_file

__all__ = [
    "HeartRateBpm",
    "Position",
    "TrackpointExtensionTPX",
    "TrackpointExtensions",
    "Trackpoint",
    "Track",
    "LapExtensionLX",
    "LapExtensions",
    "Lap",
    "Version",
    "Creator",
    "Activity",
    "Activities",
    "parse_activities_element",
    "parse_activities_from_tcx_file",
]
