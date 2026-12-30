import "fake-indexeddb/auto";
import { it, expect, vi } from "vitest";
import { XiaoyaApiClient, readSessionToken } from "../../src/platform/xiaoya/api";
import { mapCourseSnapshot } from "../../src/platform/xiaoya/mapping";
import { coursesRepository } from "../../src/storage/repositories";
const course = mapCourseSnapshot({
  courseId: "123",
  resources: [
    { id: "1", url: "https://a.ai-augmented.com.aliyuncs.com/test?Signature=abc", can_download: 0 },
  ],
});
const resource = course.resources[0]!;
it("isolates similar origins and refuses direct preview-only downloads", async () => {
  const fetchImpl = vi.fn(
    async (_url: RequestInfo | URL, _init?: RequestInit) => new Response("ok"),
  );
  let cookie = "prd-access-token=fixture";
  const client = new XiaoyaApiClient({
    fetchImpl,
    cookieSource: () => cookie,
    location: {
      origin: "https://a.ai-augmented.com",
      hostname: "a.ai-augmented.com",
      pathname: "/",
    },
  });
  await client.fetchResourceBytes(resource);
  const init = fetchImpl.mock.calls[0]![1];
  expect(init?.credentials).toBe("omit");
  expect(new Headers(init?.headers).has("authorization")).toBe(false);
  expect(init?.redirect).toBe("error");
  await expect(client.resolveResourceUrl(resource)).rejects.toMatchObject({
    code: "DOWNLOAD_NOT_PERMITTED",
  });
  cookie = "";
  await expect(client.loadCourse("123")).rejects.toMatchObject({ status: 401 });
  expect(readSessionToken("prd-access-token=%")).toBeNull();
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});
it("omits transient resource addresses from storage", async () => {
  await coursesRepository.put(course);
  expect((await coursesRepository.get("123"))?.resources[0]?.url).toBeNull();
});

it("requires an affirmative download permission even with a direct file URL", async () => {
  const client = new XiaoyaApiClient({
    location: {
      origin: "https://a.ai-augmented.com",
      hostname: "a.ai-augmented.com",
      pathname: "/",
    },
    cookieSource: () => "",
  });
  await expect(
    client.resolveResourceUrl({ ...resource, downloadAllowed: undefined }),
  ).rejects.toMatchObject({ code: "DOWNLOAD_NOT_PERMITTED" });
  expect(await client.resolveResourceUrl({ ...resource, downloadAllowed: true })).toBe(
    resource.url,
  );
});

it("selects only the scoped tenant session and notices session changes on the next visit", async () => {
  let cookie =
    "prd-access-token=legacy; WT-prd-access-token=example%3D; WT-prd-refresh-token=ignored";
  const fetchImpl = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer example=");
    return Response.json({ success: true, data: [] });
  });
  const client = new XiaoyaApiClient({
    fetchImpl,
    cookieSource: () => cookie,
    location: {
      origin: "https://whut.ai-augmented.com",
      hostname: "whut.ai-augmented.com",
      pathname: "/app/jx-web/mycourse/123456789012/resource",
    },
  });
  await client.loadCourse("123456789012");
  expect(fetchImpl).toHaveBeenCalledTimes(2);
  expect(String(fetchImpl.mock.calls[1]?.[0])).toContain("/queryCourseResources/v2?group_id=");
  expect(readSessionToken(cookie, "other.ai-augmented.com")).toBe("legacy");
  expect(readSessionToken(cookie, "whut.ai-augmented.com.invalid")).toBe("legacy");
  expect(
    readSessionToken("prd-access-token=legacy; WT-prd-access-token=%", "whut.ai-augmented.com"),
  ).toBeNull();
  cookie = "prd-access-token=legacy";
  expect(client.sessionChanged()).toBe(true);
  await expect(client.loadCourse("123456789012")).rejects.toMatchObject({ status: 401 });
  expect(fetchImpl).toHaveBeenCalledTimes(2);
});
