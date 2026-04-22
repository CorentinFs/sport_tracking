from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional


@dataclass(slots=True)
class HeartRateBpm:
    value: int


@dataclass(slots=True)
class Position:
    latitude_degrees: float
    longitude_degrees: float


@dataclass(slots=True)
class TrackpointExtensionTPX:
    speed: Optional[float] = None
    run_cadence: Optional[int] = None
    watts: Optional[int] = None


@dataclass(slots=True)
class TrackpointExtensions:
    tpx: Optional[TrackpointExtensionTPX] = None


@dataclass(slots=True)
class Trackpoint:
    time: str
    position: Optional[Position] = None
    altitude_meters: Optional[float] = None
    distance_meters: Optional[float] = None
    heart_rate_bpm: Optional[HeartRateBpm] = None
    extensions: Optional[TrackpointExtensions] = None


@dataclass(slots=True)
class Track:
    trackpoints: list[Trackpoint] = field(default_factory=list)


@dataclass(slots=True)
class LapExtensionLX:
    avg_speed: Optional[float] = None
    avg_run_cadence: Optional[int] = None
    max_run_cadence: Optional[int] = None
    avg_watts: Optional[int] = None
    max_watts: Optional[int] = None


@dataclass(slots=True)
class LapExtensions:
    lx: Optional[LapExtensionLX] = None


@dataclass(slots=True)
class Lap:
    start_time: str
    total_time_seconds: float
    distance_meters: float
    maximum_speed: Optional[float] = None
    calories: Optional[int] = None
    average_heart_rate_bpm: Optional[HeartRateBpm] = None
    maximum_heart_rate_bpm: Optional[HeartRateBpm] = None
    intensity: Optional[str] = None
    trigger_method: Optional[str] = None
    track: Optional[Track] = None
    extensions: Optional[LapExtensions] = None


@dataclass(slots=True)
class Version:
    version_major: int
    version_minor: int
    build_major: int
    build_minor: int


@dataclass(slots=True)
class Creator:
    xsi_type: Optional[str]
    name: Optional[str]
    unit_id: Optional[int]
    product_id: Optional[int]
    version: Optional[Version]


@dataclass(slots=True)
class Activity:
    sport: str
    id: str
    laps: list[Lap] = field(default_factory=list)
    creator: Optional[Creator] = None


@dataclass(slots=True)
class Activities:
    activities: list[Activity] = field(default_factory=list)
