export type StreamQuality = 'auto' | 'low' | 'sd' | 'hd' | 'fhd';

export type OperationMode = 'live_only' | 'record_fixed' | 'record_tracking';

export interface PTZConfig {
  enabled: boolean;
  host: string;
  port: number;
  user: string;
  password: string;
  auto_tracking: boolean;
  return_to_home?: boolean;
  home_preset: string;
  home_return_sec: number;
  invert_pan?: boolean;
  invert_tilt?: boolean;
  settling_sec?: number;
}

export interface DetectionConfig {
  classes: number[];
  min_confidence: number;
  cooldown_seconds: number;
  record_clip: boolean;
  post_detection_sec: number;
  max_clip_duration_sec: number;
  roi_polygon: number[][];
  notify_only_unknown: boolean;
  detect_motion: boolean;
  min_motion_area: number;
}

export interface CameraConfig {
  id: string;
  name: string;
  enabled: boolean;
  rtsp_url: string;
  ptz: PTZConfig;
  detection: DetectionConfig;
}

export interface CameraLiveStatus {
  id: string;
  name: string;
  connected: boolean;
  ptz_enabled: boolean;
  ptz_ready: boolean;
  auto_tracking: boolean;
}

export interface CameraNetworkInfo {
  interface_token: string;
  mac_address: string;
  dhcp: boolean;
  ip_address: string;
  prefix_length: number;
  gateway: string;
}

export interface VideoMetadata {
  filename: string;
  extension: string;
  size_bytes: number;
  size_mb: number;
}

export type EventClassification = 'household' | 'known' | 'unidentified' | 'dangerous' | 'motion';

export interface DetectionEvent {
  event_id: string;
  camera_id: string;
  camera_name: string;
  event_type: EventClassification;
  timestamp: number;
  max_confidence: number;
  person_count: number;
  detected_names?: string[];
  snapshot_path: string | null;
  clip_path: string | null;
  clip_status?: 'disabled' | 'recording' | 'ready' | 'failed';
  is_live?: boolean;
  video_meta: VideoMetadata | null;
}

export interface StorageStatus {
  used_gb: number;
  max_gb: number;
  percent: number;
}

export type FaceCategory = 'household' | 'known' | 'unidentified' | 'dangerous';

export interface FaceEmbeddingSample {
  id: string;
  thumbnail_path: string;
  quality_score: number;
  source?: 'manual' | 'auto';
}

export interface Profile {
  id: string;
  name: string;
  category: FaceCategory;
  notes: string;
  lives_in_house: boolean;
  relation_tag: string;
  auto_learn: boolean;
  created_at: number;
  last_seen: number;
  seen_count: number;
  thumbnails: string[];
  embeddings?: FaceEmbeddingSample[];
  manual_count?: number;
  auto_count?: number;
  embedding_count: number;
}



export type StreamQuality = 'auto' | 'low' | 'sd' | 'hd' | 'fhd';

export type OperationMode = 'live_only' | 'record_fixed' | 'record_tracking';

export interface CameraStreamMetrics {
  camera_id: string;
  connected: boolean;
  rtsp_fps: number;
  stream_fps: number;
  width: number;
  height: number;
  resolution: string;
  transfer_kb_s: number;
  bitrate_mbps: number;
  last_frame_age_sec: number;
  active_viewers: number;
}

export interface PTZConfig {
  enabled: boolean;
  host: string;
  port: number;
  user: string;
  password: string;
  auto_tracking: boolean;
  return_to_home?: boolean;
  home_preset: string;
  home_return_sec: number;
  invert_pan?: boolean;
  invert_tilt?: boolean;
  settling_sec?: number;
}

export interface DetectionConfig {
  classes: number[];
  min_confidence: number;
  cooldown_seconds: number;
  record_clip: boolean;
  post_detection_sec: number;
  max_clip_duration_sec: number;
  roi_polygon: number[][];
  notify_only_unknown: boolean;
  detect_motion: boolean;
  min_motion_area: number;
}

export interface CameraConfig {
  id: string;
  name: string;
  enabled: boolean;
  rtsp_url: string;
  ptz: PTZConfig;
  detection: DetectionConfig;
}

export interface CameraLiveStatus {
  id: string;
  name: string;
  connected: boolean;
  ptz_enabled: boolean;
  ptz_ready: boolean;
  auto_tracking: boolean;
}

export interface CameraNetworkInfo {
  interface_token: string;
  mac_address: string;
  dhcp: boolean;
  ip_address: string;
  prefix_length: number;
  gateway: string;
}

export interface VideoMetadata {
  filename: string;
  extension: string;
  size_bytes: number;
  size_mb: number;
  duration_sec?: number;
}

export type EventClassification = 'household' | 'known' | 'unidentified' | 'dangerous' | 'motion';

export interface DetectionEvent {
  event_id: string;
  camera_id: string;
  camera_name: string;
  event_type: EventClassification;
  timestamp: number;
  max_confidence: number;
  person_count: number;
  detected_names?: string[];
  snapshot_path: string | null;
  clip_path: string | null;
  clip_status?: 'disabled' | 'recording' | 'ready' | 'failed';
  is_live?: boolean;
  video_meta: VideoMetadata | null;
}

export interface StorageStatus {
  used_gb: number;
  max_gb: number;
  percent: number;
}

export type FaceCategory = 'household' | 'known' | 'unidentified' | 'dangerous';

export interface FaceEmbeddingSample {
  id: string;
  thumbnail_path: string;
  quality_score: number;
  source?: 'manual' | 'auto';
}

export interface Profile {
  id: string;
  name: string;
  category: FaceCategory;
  notes: string;
  lives_in_house: boolean;
  relation_tag: string;
  auto_learn: boolean;
  created_at: number;
  last_seen: number;
  seen_count: number;
  thumbnails: string[];
  embeddings?: FaceEmbeddingSample[];
  manual_count?: number;
  auto_count?: number;
  embedding_count: number;
}