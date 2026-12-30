import type { Annotation } from "../annotations/types";
import type { ExerciseState } from "../exercises/types";
import type { CourseSnapshot } from "../course/types";
import type { ReadingState } from "../reader/types";
import type { ReviewItem } from "../review/types";
import { database, type AppSetting, type AiCacheRecord } from "./db";

export const coursesRepository = {
  async get(courseId: string): Promise<CourseSnapshot | undefined> {
    return (await database()).get("courses", courseId);
  },
  async put(course: CourseSnapshot): Promise<void> {
    await (
      await database()
    ).put("courses", {
      ...course,
      teachers: [],
      resources: course.resources.map((r) => ({ ...r, url: null, sourceMetadata: {} })),
    });
  },
  async clear(): Promise<void> {
    await (await database()).clear("courses");
  },
};

export const readingRepository = {
  async get(documentId: string): Promise<ReadingState | undefined> {
    return (await database()).get("readingStates", documentId);
  },
  async put(state: ReadingState): Promise<void> {
    await (await database()).put("readingStates", state);
  },
};

export const annotationRepository = {
  async listByDocument(documentId: string): Promise<Annotation[]> {
    return (await database()).getAllFromIndex("annotations", "by-document", documentId);
  },
  async put(annotation: Annotation): Promise<void> {
    await (await database()).put("annotations", annotation);
  },
  async delete(id: string): Promise<void> {
    await (await database()).delete("annotations", id);
  },
  async clear(): Promise<void> {
    await (await database()).clear("annotations");
  },
};

export const reviewRepository = {
  async list(): Promise<ReviewItem[]> {
    return (await database()).getAll("reviewItems");
  },
  async put(item: ReviewItem): Promise<void> {
    await (await database()).put("reviewItems", item);
  },
  async delete(id: string): Promise<void> {
    await (await database()).delete("reviewItems", id);
  },
  async clear(): Promise<void> {
    await (await database()).clear("reviewItems");
  },
};

export const exerciseRepository = {
  async listByResource(resourceId: string): Promise<ExerciseState[]> {
    return (await database()).getAllFromIndex("exerciseStates", "by-resource", resourceId);
  },
  async put(state: ExerciseState): Promise<void> {
    await (await database()).put("exerciseStates", state);
  },
};

export const aiCacheRepository = {
  async get(key: string): Promise<AiCacheRecord | undefined> {
    return (await database()).get("aiCache", key);
  },
  async put(record: AiCacheRecord): Promise<void> {
    await (await database()).put("aiCache", record);
  },
};

export const settingsRepository = {
  async get<T>(key: string, fallback: T): Promise<T> {
    const record = await (await database()).get("settings", key);
    return record ? (record.value as T) : fallback;
  },
  async put(key: string, value: unknown): Promise<void> {
    const setting: AppSetting = { key, value };
    await (await database()).put("settings", setting);
  },
  async clear(): Promise<void> {
    await (await database()).clear("settings");
  },
};

export async function clearAllLocalData(): Promise<void> {
  const db = await database();
  const tx = db.transaction([...db.objectStoreNames], "readwrite");
  for (const name of db.objectStoreNames) void tx.objectStore(name).clear();
  await tx.done;
}
