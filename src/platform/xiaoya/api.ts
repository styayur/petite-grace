import { downloadPermission, mapCourseSnapshot } from "./mapping";
import type {
  AuthorizedPlayback,
  AuthorizedResource,
  CourseAdapter,
  CourseSnapshot,
  ResourceAccessIntent,
  ResourceRecord,
  XiaoyaVisitData,
} from "./types";
import { resolveAliyunVodPlayback } from "./video";
import {
  authorizedResourceFromUrl,
  decryptXiaoyaFileUrl,
  fetchAuthorizedResourceBytes,
  DEFAULT_RESOURCE_HOST_SUFFIXES,
  ResourceAccessError,
} from "./resource";

const COURSE_PATH_PATTERN = /\/app\/jx-web\/mycourse\/(\d{10,})/;
const DEFAULT_HOST_SUFFIXES = DEFAULT_RESOURCE_HOST_SUFFIXES;
const MAX_JSON_BYTES = 8 * 1024 * 1024;

export class XiaoyaApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "XiaoyaApiError";
  }
}

export function getCourseIdFromLocation(location: Pick<Location, "pathname">): string | null {
  return COURSE_PATH_PATTERN.exec(location.pathname)?.[1] ?? null;
}

export function readSessionToken(cookieSource: string, hostname = ""): string | null {
  const parts = cookieSource.split(";");
  const tenantKey = "WT-prd-access-token";
  const key =
    hostname === "whut.ai-augmented.com" &&
    parts.some((part) => part.trimStart().startsWith(tenantKey + "="))
      ? tenantKey
      : "prd-access-token";
  for (const part of parts) {
    const [name, ...rest] = part.trim().split("=");
    if (name === key) {
      try {
        return decodeURIComponent(rest.join("=")) || null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function isAllowedResourceUrl(
  rawUrl: string,
  allowedSuffixes = DEFAULT_HOST_SUFFIXES,
): boolean {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:") return false;
    return allowedSuffixes.some(
      (suffix) => url.hostname === suffix || url.hostname.endsWith(`.${suffix}`),
    );
  } catch {
    return false;
  }
}

function responseIsJson(response: Response): boolean {
  return (response.headers.get("content-type") ?? "").toLowerCase().includes("json");
}

async function readBoundedJson(response: Response): Promise<unknown> {
  const length = Number(response.headers.get("content-length") ?? "0");
  if (length > MAX_JSON_BYTES) throw new XiaoyaApiError("RESPONSE_TOO_LARGE", "平台响应过大");
  const text = await response.text();
  if (text.length > MAX_JSON_BYTES) throw new XiaoyaApiError("RESPONSE_TOO_LARGE", "平台响应过大");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new XiaoyaApiError("INVALID_JSON", "平台返回了无法解析的数据");
  }
}

interface ApiEnvelope {
  success?: boolean;
  code?: number | string;
  message?: string;
  data?: unknown;
}

function asEnvelope(value: unknown): ApiEnvelope {
  return value && typeof value === "object" ? (value as ApiEnvelope) : {};
}

export interface XiaoyaApiClientOptions {
  fetchImpl?: typeof fetch;
  location?: Pick<Location, "origin" | "hostname" | "pathname">;
  cookieSource?: () => string;
  now?: () => Date;
  allowedResourceHosts?: string[];
}

export class XiaoyaApiClient implements CourseAdapter {
  private readonly fetchImpl: typeof fetch;
  private readonly location: Pick<Location, "origin" | "hostname" | "pathname">;
  private readonly cookieSource: () => string;
  private readonly now: () => Date;
  private readonly allowedResourceHosts: string[];
  private readonly initialSession: string | null;
  private readonly lifetime = new AbortController();
  dispose() {
    this.lifetime.abort();
  }
  sessionChanged() {
    return this.initialSession !== this.getSessionToken();
  }

  constructor(options: XiaoyaApiClientOptions = {}) {
    this.fetchImpl = options.fetchImpl ?? fetch.bind(globalThis);
    this.location = options.location ?? window.location;
    this.cookieSource = options.cookieSource ?? (() => document.cookie);
    this.initialSession = this.getSessionToken();
    this.now = options.now ?? (() => new Date());
    this.allowedResourceHosts = options.allowedResourceHosts ?? DEFAULT_HOST_SUFFIXES;
  }

  getCourseId(): string | null {
    return getCourseIdFromLocation(this.location);
  }

  getResourceId() {
    return new URLSearchParams((this.location as Partial<Location>).search ?? "").get("resourceId");
  }
  private getSessionToken(): string | null {
    return readSessionToken(this.cookieSource(), this.location.hostname);
  }

  private sameOrigin(path: string): string {
    return new URL(path, this.location.origin).toString();
  }

  private async requestJson(path: string, init: RequestInit = {}): Promise<ApiEnvelope> {
    if (this.sessionChanged())
      throw new XiaoyaApiError("SESSION_CHANGED", "登录已变化，请重新打开课程", 401);
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    const token = this.getSessionToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    const response = await this.fetchImpl(this.sameOrigin(path), {
      ...init,
      headers,
      credentials: "include",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.any([this.lifetime.signal, init.signal ?? AbortSignal.timeout(20_000)]),
    });
    if (!response.ok) {
      throw new XiaoyaApiError(
        "HTTP_ERROR",
        `平台请求失败（HTTP ${response.status}）`,
        response.status,
      );
    }
    if (!responseIsJson(response)) {
      throw new XiaoyaApiError("INVALID_CONTENT_TYPE", "平台没有返回 JSON 数据", response.status);
    }
    return asEnvelope(await readBoundedJson(response));
  }

  async loadCourse(courseId: string): Promise<CourseSnapshot> {
    const visitEnvelope = await this.requestJson("/api/jx-iresource/statistics/group/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ group_id: courseId, role_type: "normal" }),
    });
    if (!visitEnvelope.success) {
      throw new XiaoyaApiError("VISIT_FAILED", "无法读取课程信息");
    }
    const visit = visitEnvelope.data as XiaoyaVisitData;
    const courseSiteId = visit?.site_id ? String(visit.site_id) : null;

    const route =
      this.location.hostname === "whut.ai-augmented.com"
        ? "queryCourseResources/v2"
        : "queryCourseResources";
    const resourcePath =
      "/api/jx-iresource/resource/" + route + "?group_id=" + encodeURIComponent(courseId);
    let resourceEnvelope = await this.requestJson(resourcePath);
    if (String(resourceEnvelope.code) === "50007" && courseSiteId) {
      const access = await this.requestJson(
        `/api/jx-iresource/group/access/authorization?site_id=${encodeURIComponent(courseSiteId)}&role_type=4`,
      );
      const accessToken = asEnvelope(access).data as { access_group_token?: string } | undefined;
      if (accessToken?.access_group_token) {
        resourceEnvelope = await this.requestJson(resourcePath, {
          headers: { "X-Course-Access": accessToken.access_group_token },
        });
      }
    }
    if (!resourceEnvelope.success) {
      throw new XiaoyaApiError("RESOURCES_FAILED", "无法读取课程资源");
    }

    return mapCourseSnapshot({
      courseId,
      visit,
      resources: resourceEnvelope.data,
      fetchedAt: this.now().toISOString(),
      source: "live",
    });
  }

  async resolveVideoPlayback(resource: ResourceRecord): Promise<AuthorizedPlayback> {
    const fallbackPlatformUrl = this.sameOrigin(
      `/app/jx-web/mycourse/${encodeURIComponent(resource.courseId)}?resourceId=${encodeURIComponent(resource.id)}`,
    );
    if (resource.url) {
      const authorized = authorizedResourceFromUrl({
        rawUrl: resource.url,
        intent: "preview",
        allowedHostSuffixes: this.allowedResourceHosts,
        now: this.now(),
      });
      return {
        url: authorized.url,
        kind: /\.m3u8(?:$|\?)/i.test(authorized.url) ? "hls" : "mp4",
        expiresAt: authorized.expiresAt,
        requiresPlatformAuth: new URL(resource.url).origin === this.location.origin,
        fallbackPlatformUrl,
      };
    }

    let videoId = resource.videoId ?? null;
    if (!videoId) {
      const resourceEnvelope = await this.requestJson(
        `/api/jx-iresource/resource/queryResource?node_id=${encodeURIComponent(resource.id)}`,
      );
      const resourceData = resourceEnvelope.data as
        { resource?: { video_id?: string | number; videoId?: string | number } } | undefined;
      const rawVideoId = resourceData?.resource?.video_id ?? resourceData?.resource?.videoId;
      videoId = rawVideoId ? String(rawVideoId) : null;
    }
    if (!videoId) {
      throw new ResourceAccessError("NO_RESOURCE_ID", "该视频没有可用的播放标识");
    }

    const authEnvelope = await this.requestJson(
      `/api/jx-oresource/vod/video/play_auth/${encodeURIComponent(videoId)}?is_public=1`,
    );
    const authData = authEnvelope.data as
      | {
          private_vod?: Array<{
            private_url?: string;
            url?: string;
            play_url?: string;
            format?: string;
          }>;
          play_auth?: string;
          play_url?: string;
          video_url?: string;
          url?: string;
        }
      | undefined;

    let rawUrl: string | null = null;
    let kind: "mp4" | "hls" = "mp4";
    const privateVod = authData?.private_vod?.find(
      (item) => item.private_url || item.url || item.play_url,
    );
    if (privateVod) {
      rawUrl = privateVod.private_url ?? privateVod.url ?? privateVod.play_url ?? null;
      if (/\.m3u8(?:$|\?)/i.test(rawUrl ?? "") || privateVod.format === "m3u8") kind = "hls";
    } else if (authData?.play_auth) {
      const resolved = await resolveAliyunVodPlayback(authData.play_auth);
      rawUrl = resolved.url;
      kind = resolved.kind;
    } else {
      rawUrl = authData?.play_url ?? authData?.video_url ?? authData?.url ?? null;
      if (/\.m3u8(?:$|\?)/i.test(rawUrl ?? "")) kind = "hls";
    }
    if (!rawUrl) {
      throw new ResourceAccessError("UNSUPPORTED_RESOURCE_URL", "平台没有返回可用视频播放地址");
    }
    const authorized = authorizedResourceFromUrl({
      rawUrl,
      intent: "preview",
      requiresPlatformAuth: new URL(rawUrl).origin === this.location.origin,
      allowedHostSuffixes: this.allowedResourceHosts,
      now: this.now(),
    });
    return {
      url: authorized.url,
      kind,
      expiresAt: authorized.expiresAt,
      requiresPlatformAuth: authorized.requiresPlatformAuth,
      fallbackPlatformUrl,
    };
  }
  async resolveAuthorizedResource(
    resource: ResourceRecord,
    intent: ResourceAccessIntent = "preview",
  ): Promise<AuthorizedResource> {
    if (this.sessionChanged()) throw new XiaoyaApiError("SESSION_CHANGED", "登录已变化", 401);
    if (
      intent === "download" &&
      (resource.downloadAllowed === false || (!resource.quoteId && !resource.downloadAllowed))
    )
      throw new ResourceAccessError("DOWNLOAD_NOT_PERMITTED", "仅允许预览", 403);
    if (resource.url && !(intent === "download" && resource.quoteId)) {
      return authorizedResourceFromUrl({
        rawUrl: resource.url,
        intent,
        previewOnly: false,
        requiresPlatformAuth: new URL(resource.url).origin === this.location.origin,
        source:
          new URL(resource.url).origin === this.location.origin ? "platform-file-access" : "direct",
        allowedHostSuffixes: this.allowedResourceHosts,
        now: this.now(),
      });
    }
    if (!resource.quoteId) {
      throw new ResourceAccessError("NO_RESOURCE_ID", "该资源没有可用的文件标识");
    }

    const envelope = await this.requestJson(
      `/api/jx-oresource/cloud/file_url/${encodeURIComponent(resource.quoteId)}`,
    );
    const data = envelope.data as
      | {
          url?: string;
          is_encryption?: boolean | number | string;
          preview_only?: boolean;
          is_preview?: boolean;
          can_download?: boolean;
          download_permission?: boolean;
          expires_at?: string;
          file_access_id?: string;
        }
      | undefined;

    if (envelope.success === false || (!data?.url && !data?.file_access_id))
      throw new ResourceAccessError("NO_RESOURCE_URL", "平台未提供资源地址", 404);
    let rawUrl = data?.url;
    if (!rawUrl) {
      const accessId = data?.file_access_id ?? resource.quoteId;
      rawUrl = this.sameOrigin(
        `/api/jx-oresource/cloud/file_access/${encodeURIComponent(accessId)}`,
      );
    }
    if (data?.is_encryption && data.is_encryption !== "0" && data.is_encryption !== 0) {
      rawUrl = decryptXiaoyaFileUrl(rawUrl);
    }
    const permission = downloadPermission(data);
    const previewOnly =
      permission === false ||
      (intent === "download" && permission !== true && resource.downloadAllowed !== true);
    const authorized = authorizedResourceFromUrl({
      rawUrl,
      intent,
      previewOnly,
      requiresPlatformAuth: new URL(rawUrl).origin === this.location.origin,
      source: new URL(rawUrl).origin === this.location.origin ? "platform-file-access" : undefined,
      allowedHostSuffixes: this.allowedResourceHosts,
      now: this.now(),
    });
    if (data?.expires_at) {
      authorized.expiresAt = data.expires_at;
      if (Date.parse(data.expires_at) <= this.now().getTime())
        throw new ResourceAccessError("EXPIRED_LINK", "授权已过期");
    }
    return authorized;
  }

  async resolveResourceUrl(
    resource: ResourceRecord,
    intent: ResourceAccessIntent = "download",
  ): Promise<string> {
    return (await this.resolveAuthorizedResource(resource, intent)).url;
  }

  async openDownload(resource: ResourceRecord, signal: AbortSignal) {
    signal.throwIfAborted();
    const file = await this.resolveAuthorizedResource(resource, "download");
    if (this.sessionChanged()) throw new XiaoyaApiError("SESSION_CHANGED", "登录已变化", 401);
    const local = new URL(file.url).origin === this.location.origin;
    const token = local ? this.getSessionToken() : null;
    return this.fetchImpl(file.url, {
      signal: AbortSignal.any([signal, this.lifetime.signal, AbortSignal.timeout(120000)]),
      credentials: local ? "include" : "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      headers: token ? { Authorization: "Bearer " + token } : {},
    });
  }
  async fetchResourceBytes(
    resource: ResourceRecord,
    options: {
      signal?: AbortSignal;
      range?: { start: number; end: number };
      maxBytes?: number;
    } = {},
  ): Promise<ArrayBuffer> {
    const authorized = await this.resolveAuthorizedResource(resource, "preview");
    return fetchAuthorizedResourceBytes(authorized, {
      fetchImpl: this.fetchImpl,
      signal: options.signal
        ? AbortSignal.any([options.signal, this.lifetime.signal])
        : this.lifetime.signal,
      range: options.range,
      maxBytes: options.maxBytes,
      allowedHostSuffixes: this.allowedResourceHosts,
      platformOrigin: this.location.origin,
      sessionToken: this.getSessionToken(),
      requiresPlatformAuth: authorized.requiresPlatformAuth,
    });
  }
}
