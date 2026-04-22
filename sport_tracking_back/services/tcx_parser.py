from __future__ import annotations

from typing import Callable, Optional, TypeVar
from xml.etree import ElementTree as ET

try:
    from ..bean.tcx_beans import (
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

T = TypeVar("T")

NS = {
    "tcx": "http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2",
    "ns3": "http://www.garmin.com/xmlschemas/ActivityExtension/v2",
}


def _get_text(
    element: ET.Element,
    path: str,
    caster: Callable[[str], T],
    default: Optional[T] = None,
    namespaces: dict[str, str] = NS,
) -> Optional[T]:
    found = element.find(path, namespaces)
    if found is None or found.text is None:
        return default
    return caster(found.text)


def _parse_heart_rate(element: Optional[ET.Element]) -> Optional[HeartRateBpm]:
    if element is None:
        return None
    value = _get_text(element, "tcx:Value", int)
    return HeartRateBpm(value=value) if value is not None else None


def _parse_position(element: Optional[ET.Element]) -> Optional[Position]:
    if element is None:
        return None
    latitude = _get_text(element, "tcx:LatitudeDegrees", float)
    longitude = _get_text(element, "tcx:LongitudeDegrees", float)
    if latitude is None or longitude is None:
        return None
    return Position(latitude_degrees=latitude, longitude_degrees=longitude)


def _parse_trackpoint_extensions(element: Optional[ET.Element]) -> Optional[TrackpointExtensions]:
    if element is None:
        return None

    tpx = element.find("ns3:TPX", NS)
    if tpx is None:
        return None

    return TrackpointExtensions(
        tpx=TrackpointExtensionTPX(
            speed=_get_text(tpx, "ns3:Speed", float),
            run_cadence=_get_text(tpx, "ns3:RunCadence", int),
            watts=_get_text(tpx, "ns3:Watts", int),
        )
    )


def _parse_trackpoint(element: ET.Element) -> Trackpoint:
    return Trackpoint(
        time=_get_text(element, "tcx:Time", str, default="") or "",
        position=_parse_position(element.find("tcx:Position", NS)),
        altitude_meters=_get_text(element, "tcx:AltitudeMeters", float),
        distance_meters=_get_text(element, "tcx:DistanceMeters", float),
        heart_rate_bpm=_parse_heart_rate(element.find("tcx:HeartRateBpm", NS)),
        extensions=_parse_trackpoint_extensions(element.find("tcx:Extensions", NS)),
    )


def _parse_track(element: Optional[ET.Element]) -> Optional[Track]:
    if element is None:
        return None
    points = [_parse_trackpoint(tp) for tp in element.findall("tcx:Trackpoint", NS)]
    return Track(trackpoints=points)


def _parse_lap_extensions(element: Optional[ET.Element]) -> Optional[LapExtensions]:
    if element is None:
        return None

    lx = element.find("ns3:LX", NS)
    if lx is None:
        return None

    return LapExtensions(
        lx=LapExtensionLX(
            avg_speed=_get_text(lx, "ns3:AvgSpeed", float),
            avg_run_cadence=_get_text(lx, "ns3:AvgRunCadence", int),
            max_run_cadence=_get_text(lx, "ns3:MaxRunCadence", int),
            avg_watts=_get_text(lx, "ns3:AvgWatts", int),
            max_watts=_get_text(lx, "ns3:MaxWatts", int),
        )
    )


def _parse_lap(element: ET.Element) -> Lap:
    return Lap(
        start_time=element.attrib.get("StartTime", ""),
        total_time_seconds=_get_text(element, "tcx:TotalTimeSeconds", float, default=0.0) or 0.0,
        distance_meters=_get_text(element, "tcx:DistanceMeters", float, default=0.0) or 0.0,
        maximum_speed=_get_text(element, "tcx:MaximumSpeed", float),
        calories=_get_text(element, "tcx:Calories", int),
        average_heart_rate_bpm=_parse_heart_rate(element.find("tcx:AverageHeartRateBpm", NS)),
        maximum_heart_rate_bpm=_parse_heart_rate(element.find("tcx:MaximumHeartRateBpm", NS)),
        intensity=_get_text(element, "tcx:Intensity", str),
        trigger_method=_get_text(element, "tcx:TriggerMethod", str),
        track=_parse_track(element.find("tcx:Track", NS)),
        extensions=_parse_lap_extensions(element.find("tcx:Extensions", NS)),
    )


def _parse_version(element: Optional[ET.Element]) -> Optional[Version]:
    if element is None:
        return None
    major = _get_text(element, "tcx:VersionMajor", int)
    minor = _get_text(element, "tcx:VersionMinor", int)
    build_major = _get_text(element, "tcx:BuildMajor", int)
    build_minor = _get_text(element, "tcx:BuildMinor", int)
    if None in (major, minor, build_major, build_minor):
        return None
    return Version(
        version_major=major,
        version_minor=minor,
        build_major=build_major,
        build_minor=build_minor,
    )


def _parse_creator(element: Optional[ET.Element]) -> Optional[Creator]:
    if element is None:
        return None
    return Creator(
        xsi_type=element.attrib.get("{http://www.w3.org/2001/XMLSchema-instance}type"),
        name=_get_text(element, "tcx:Name", str),
        unit_id=_get_text(element, "tcx:UnitId", int),
        product_id=_get_text(element, "tcx:ProductID", int),
        version=_parse_version(element.find("tcx:Version", NS)),
    )


def parse_activities_element(activities_element: ET.Element) -> Activities:
    items: list[Activity] = []
    for activity_element in activities_element.findall("tcx:Activity", NS):
        items.append(
            Activity(
                sport=activity_element.attrib.get("Sport", ""),
                id=_get_text(activity_element, "tcx:Id", str, default="") or "",
                laps=[_parse_lap(lap) for lap in activity_element.findall("tcx:Lap", NS)],
                creator=_parse_creator(activity_element.find("tcx:Creator", NS)),
            )
        )
    return Activities(activities=items)


def parse_activities_from_tcx_file(file_path: str) -> Activities:
    tree = ET.parse(file_path)
    root = tree.getroot()
    activities_element = root.find("tcx:Activities", NS)
    if activities_element is None:
        return Activities()
    return parse_activities_element(activities_element)
